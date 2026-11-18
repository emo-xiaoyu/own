import asyncio
import json
from collections.abc import AsyncIterator
from datetime import datetime, timezone

from fastapi import APIRouter, Depends, HTTPException, status
from fastapi.responses import StreamingResponse
from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession

from app.core.deps import get_current_user
from app.db.session import get_db
from app.models.chat import ChatMessage, ChatSession
from app.models.memory import AgentMemory
from app.models.user import User
from app.schemas.chat import ChatCompleteIn, ChatMessageOut, ChatSessionCreate, ChatSessionOut
from app.services import agent_service, runtime_config
from app.services.ai_service import AIError

router = APIRouter(prefix="/chat", tags=["chat"])

DEFAULT_TITLE = "新对话"
HISTORY_LOAD_LIMIT = 500  # 单次会话最多取这么多条参与上下文管理
MEMORY_INJECT_LIMIT = 30  # 注入系统提示的长期记忆条数


def _sse(payload: dict) -> str:
    return f"data: {json.dumps(payload, ensure_ascii=False)}\n\n"


@router.get("/sessions", response_model=list[ChatSessionOut])
async def list_sessions(
    user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    stmt = select(ChatSession).order_by(ChatSession.updated_at.desc())
    return (await db.scalars(stmt)).all()


@router.post("/sessions", response_model=ChatSessionOut, status_code=status.HTTP_201_CREATED)
async def create_session(
    body: ChatSessionCreate | None = None,
    user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    session = ChatSession(title=(body.title if body and body.title else DEFAULT_TITLE))
    db.add(session)
    await db.commit()
    await db.refresh(session)
    return session


@router.delete("/sessions/{session_id}", status_code=status.HTTP_204_NO_CONTENT)
async def delete_session(
    session_id: int,
    user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    session = await db.get(ChatSession, session_id)
    if session is None:
        raise HTTPException(status.HTTP_404_NOT_FOUND, "会话不存在")
    await db.delete(session)  # messages 配置了级联删除
    await db.commit()


@router.get("/sessions/{session_id}/messages", response_model=list[ChatMessageOut])
async def list_messages(
    session_id: int,
    user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    session = await db.get(ChatSession, session_id)
    if session is None:
        raise HTTPException(status.HTTP_404_NOT_FOUND, "会话不存在")
    stmt = (
        select(ChatMessage)
        .where(ChatMessage.session_id == session_id)
        .order_by(ChatMessage.id)
    )
    return (await db.scalars(stmt)).all()


@router.post("/sessions/{session_id}/completions")
async def completions(
    session_id: int,
    body: ChatCompleteIn,
    user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    """流式对话（deepagents 智能体）：SSE 返回 {delta} 增量、{tool} 工具事件，
    结束发送 {done: true}，出错发送 {error}。"""
    session = await db.get(ChatSession, session_id)
    if session is None:
        raise HTTPException(status.HTTP_404_NOT_FOUND, "会话不存在")

    # ---- 上下文管理：预算化窗口 + 滚动摘要 + 长期记忆 ----
    all_msgs = (
        await db.scalars(
            select(ChatMessage)
            .where(ChatMessage.session_id == session_id)
            .order_by(ChatMessage.id)
            .limit(HISTORY_LOAD_LIMIT)
        )
    ).all()
    window = agent_service.pick_tail_by_budget(all_msgs)

    system_notes: list[str] = []
    if session.summary:
        system_notes.append(f"本会话较早对话的滚动摘要：\n{session.summary}")
    memories = (
        await db.scalars(
            select(AgentMemory).order_by(AgentMemory.id.desc()).limit(MEMORY_INJECT_LIMIT)
        )
    ).all()
    if memories:
        mem_lines = "\n".join(f"- [{m.kind}] {m.content}" for m in reversed(memories))
        system_notes.append(f"关于用户的长期记忆（跨会话保留）：\n{mem_lines}")

    db.add(ChatMessage(session_id=session_id, role="user", content=body.content))
    if session.title == DEFAULT_TITLE:
        session.title = body.content[:30]
    session.updated_at = datetime.now(timezone.utc)
    await db.commit()

    # 主体系统提示由智能体自带，这里传窗口内历史 + 动态背景
    messages = [{"role": m.role, "content": m.content} for m in window]
    messages.append({"role": "user", "content": body.content})

    async def event_stream() -> AsyncIterator[str]:
        chunks: list[str] = []
        try:
            if not runtime_config.chat_configured():
                raise AIError("AI 服务未配置：请在「设置 → AI 服务」填写 API Key 与模型名并保存")
            async for event in agent_service.stream_agent(messages, system_notes=system_notes):
                if "delta" in event:
                    chunks.append(event["delta"])
                    yield _sse({"delta": event["delta"]})
                elif "tool" in event:
                    yield _sse({"tool": event["tool"]})
        except AIError as e:
            yield _sse({"error": str(e)})
            return
        finally:
            # 无论流式正常结束还是客户端中断，都保留已生成的部分回复
            if chunks:
                db.add(ChatMessage(session_id=session_id, role="assistant", content="".join(chunks)))
                session.updated_at = datetime.now(timezone.utc)
                await db.commit()
        # 回答已完整送达：后台把滑出窗口的旧消息滚动摘要（不影响本次响应速度）
        try:
            asyncio.create_task(agent_service.compact_session(session_id))
        except RuntimeError:
            pass  # 事件循环已在关闭（如停机），跳过
        yield _sse({"done": True})

    return StreamingResponse(
        event_stream(),
        media_type="text/event-stream",
        headers={"Cache-Control": "no-cache", "X-Accel-Buffering": "no"},
    )
