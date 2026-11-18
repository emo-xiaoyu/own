"""长期记忆 + 上下文管理的单元/接口测试。"""

import pytest

from app.models.chat import ChatMessage, ChatSession
from app.models.memory import AgentMemory
from app.services.agent_service import pick_tail_by_budget


# ---------- pick_tail_by_budget（纯函数） ----------


def _msg(role, content):
    return {"role": role, "content": content}


def test_pick_tail_within_budget_keeps_all():
    msgs = [_msg("user", "你好"), _msg("assistant", "你好呀"), _msg("user", "在吗")]
    assert pick_tail_by_budget(msgs, budget=1000) == msgs


def test_pick_tail_trims_oldest_beyond_budget():
    msgs = [
        _msg("user", "很长的旧消息" * 20),
        _msg("assistant", "很长的旧回答" * 20),
        _msg("user", "短问题一"),
        _msg("assistant", "短回答一"),
        _msg("user", "短问题二"),
        _msg("assistant", "短回答二"),
    ]
    tail = pick_tail_by_budget(msgs, budget=100)
    # 旧的超预算消息被裁掉，最近的短消息保留且顺序不变
    assert tail == msgs[2:]


def test_pick_tail_always_keeps_recent_min():
    # 每条都超预算时，也要保住最近 4 条
    msgs = [_msg("user", "x" * 200) for _ in range(6)]
    tail = pick_tail_by_budget(msgs, budget=10, keep_min=4)
    assert len(tail) == 4
    assert tail == msgs[-4:]


def test_pick_tail_empty():
    assert pick_tail_by_budget([]) == []


# ---------- remember / recall 工具（走 SessionLocal，需自建表） ----------


async def test_remember_and_recall_tools():
    from app.db.base import Base
    from app.db.session import SessionLocal, engine

    async with engine.begin() as conn:
        await conn.run_sync(Base.metadata.create_all)

    from app.services import agent_service as svc

    out = await svc.remember.ainvoke({"content": "用户偏好简洁的回答", "kind": "preference"})
    assert "已记住" in out

    out = await svc.recall_memories.ainvoke({"query": "偏好"})
    assert "用户偏好简洁的回答" in out
    out = await svc.recall_memories.ainvoke({"query": "绝对不存在的关键词xyz"})
    assert "没有包含该关键词" in out or "为空" in out


# ---------- completions 注入长期记忆与会话摘要 ----------


async def test_completions_injects_memory_and_summary(client, auth_headers, session_factory, monkeypatch):
    # 种数据：一条长期记忆 + 一个带摘要的会话
    async with session_factory() as db:
        db.add(AgentMemory(content="用户在养一株向日葵", kind="fact"))
        session = ChatSession(title="旧会话", summary="用户之前讨论过浇水频率。")
        db.add(session)
        await db.commit()
        await db.refresh(session)
        session_id = session.id

    captured: dict = {}

    async def fake_stream(messages, system_notes=None):
        captured["messages"] = messages
        captured["notes"] = system_notes or []
        yield {"delta": "好的"}

    monkeypatch.setattr("app.services.runtime_config.chat_configured", lambda: True)
    monkeypatch.setattr("app.api.chat.agent_service.stream_agent", fake_stream)
    # 压实任务会开自己的 SessionLocal（连的是另一套测试库），直接跳过
    async def no_compact(_sid):
        return None
    monkeypatch.setattr("app.api.chat.agent_service.compact_session", no_compact)

    resp = await client.post(
        f"/api/chat/sessions/{session_id}/completions",
        json={"content": "接着聊"},
        headers=auth_headers,
    )
    assert resp.status_code == 200

    notes_text = "\n".join(captured["notes"])
    assert "长期记忆" in notes_text
    assert "用户在养一株向日葵" in notes_text
    assert "滚动摘要" in notes_text
    assert "浇水频率" in notes_text
    # 新消息确实传给了模型
    assert captured["messages"][-1]["content"] == "接着聊"


async def test_completions_trims_long_history_to_budget(client, auth_headers, session_factory, monkeypatch):
    async with session_factory() as db:
        session = ChatSession(title="长会话")
        db.add(session)
        await db.commit()
        await db.refresh(session)
        session_id = session.id
        # 60 条长消息（每条约 600 字 ≈ 3.6 万字总量）：窗口必须裁掉最旧的一部分
        for i in range(60):
            db.add(
                ChatMessage(
                    session_id=session_id,
                    role="user" if i % 2 == 0 else "assistant",
                    content=f"第{i}条" + "内容" * 300,
                )
            )
        await db.commit()

    captured: dict = {}

    async def fake_stream(messages, system_notes=None):
        captured["messages"] = messages
        yield {"delta": "收到"}

    monkeypatch.setattr("app.services.runtime_config.chat_configured", lambda: True)
    monkeypatch.setattr("app.api.chat.agent_service.stream_agent", fake_stream)

    async def no_compact(_sid):
        return None

    monkeypatch.setattr("app.api.chat.agent_service.compact_session", no_compact)

    resp = await client.post(
        f"/api/chat/sessions/{session_id}/completions",
        json={"content": "最新问题"},
        headers=auth_headers,
    )
    assert resp.status_code == 200

    msgs = captured["messages"]
    assert len(msgs) < 61  # 没有全量带入
    assert msgs[-1]["content"] == "最新问题"
    total_chars = sum(len(m["content"]) for m in msgs)
    assert total_chars < 14000 + 400 * 4  # 预算 + keep_min 余量
