"""全站中枢 AI 工具链（workbench_tools）单元测试。"""

from datetime import datetime, timedelta, timezone

import pytest

from app.db.base import Base
from app.db.session import SessionLocal, engine
from app.models.digest import Digest
from app.models.note import Note
from app.models.project import Project
from app.models.todo import Todo
from app.services import workbench_tools as wt


@pytest.fixture(autouse=True)
async def _ensure_tables():
    async with engine.begin() as conn:
        await conn.run_sync(Base.metadata.drop_all)
        await conn.run_sync(Base.metadata.create_all)
    yield


async def test_todos_list_and_complete():
    async with SessionLocal() as db:
        t1 = Todo(title="高优待办", priority=2, done=False)
        t2 = Todo(title="已完成事项", priority=0, done=True)
        db.add_all([t1, t2])
        await db.commit()
        await db.refresh(t1)
        t1_id = t1.id

    pending = await wt.list_todos.ainvoke({"status": "pending"})
    assert "高优待办" in pending
    assert "已完成事项" not in pending

    done_msg = await wt.complete_todo.ainvoke({"todo_id": t1_id, "done": True})
    assert "已完成" in done_msg

    pending_after = await wt.list_todos.ainvoke({"status": "pending"})
    assert "当前没有未完成待办" in pending_after

    missing = await wt.complete_todo.ainvoke({"todo_id": 99999})
    assert "未找到待办" in missing


async def test_notes_list_filters_by_query_and_tag():
    async with SessionLocal() as db:
        db.add_all(
            [
                Note(title="FastAPI 异步实践", content_md="SQLAlchemy 2.0", tags=["python", "backend"]),
                Note(title="种瓜日志", content_md="今天浇水了", tags=["garden"]),
            ]
        )
        await db.commit()

    by_query = await wt.list_notes.ainvoke({"query": "SQLAlchemy"})
    assert "FastAPI 异步实践" in by_query
    assert "种瓜日志" not in by_query

    by_tag = await wt.list_notes.ainvoke({"tag": "garden"})
    assert "种瓜日志" in by_tag
    assert "FastAPI 异步实践" not in by_tag


async def test_projects_create_and_update_task_recomputes_progress():
    async with SessionLocal() as db:
        proj = Project(name="Kora OS", description="个人智能工作台", repo_path="user/kora-os")
        db.add(proj)
        await db.commit()
        await db.refresh(proj)
        pid = proj.id

    r1 = await wt.create_project_task.ainvoke(
        {"project_id": pid, "title": "补齐 Agent 工具链", "priority": 2, "assignee": "coding_agent"}
    )
    assert "补齐 Agent 工具链" in r1
    assert "进度：0%" in r1

    r2 = await wt.create_project_task.ainvoke(
        {"project_id": pid, "title": "写单元测试", "status": "done"}
    )
    assert "进度：50%" in r2

    listed = await wt.list_projects.ainvoke({"include_tasks": True})
    assert "Kora OS" in listed
    assert "补齐 Agent 工具链" in listed

    # 把第一个任务也标记为 done -> 进度应变为 100%
    upd = await wt.update_project_task_status.ainvoke({"task_id": 1, "status": "done"})
    assert "100%" in upd


async def test_learning_create_and_list(monkeypatch):
    async def fake_complete(**_kwargs):
        return (
            '{"title":"LangGraph 入门","tags":["AI","Agent"],'
            '"summary_md":"# LangGraph\\n核心状态机","flashcards":[{"q":"什么是节点？","a":"执行步骤"}]}'
        )

    monkeypatch.setattr(wt, "complete_text", fake_complete)

    created = await wt.create_learning_item.ainvoke({"topic_or_url": "LangGraph"})
    assert "LangGraph 入门" in created
    assert "1 张自测闪卡" in created

    listed = await wt.list_learning_items.ainvoke({})
    assert "LangGraph 入门" in listed
    assert "1/1" in listed


async def test_coding_task_inherits_project_repo_and_lists():
    async with SessionLocal() as db:
        proj = Project(name="Kora", repo_path="/workspaces/kora")
        db.add(proj)
        await db.commit()
        await db.refresh(proj)
        pid = proj.id

    res = await wt.create_coding_task.ainvoke(
        {"title": "实现 Cmd+K", "instruction": "添加全局搜索命令面板", "project_id": pid}
    )
    assert "实现 Cmd+K" in res
    assert "/workspaces/kora" in res

    listed = await wt.list_coding_tasks.ainvoke({})
    assert "实现 Cmd+K" in listed
    assert "/workspaces/kora" in listed


async def test_digests_and_workbench_overview():
    now = datetime.now(timezone.utc)
    async with SessionLocal() as db:
        db.add(Todo(title="检查部署日志", priority=2))
        db.add(Project(name="Kora OS", progress=60))
        db.add(
            Digest(
                kind="daily",
                title="2026-12-10 · 每日复盘",
                period_start=now - timedelta(days=1),
                period_end=now,
                summary_md="## 核心进展\n完成了全站工具链。",
            )
        )
        await db.commit()

    digests = await wt.list_digests.ainvoke({})
    assert "2026-12-10 · 每日复盘" in digests

    overview = await wt.get_workbench_overview.ainvoke({})
    assert "检查部署日志" in overview
    assert "Kora OS" in overview
    assert "2026-12-10 · 每日复盘" in overview
