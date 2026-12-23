"""P0 回归测试：工作台中枢 API（总览 / 跨模块搜索 / 统一速记 / 记忆管理）与 Kora Agent 全域工具箱。"""

import json

import pytest

from app.models.coding_task import CodingTask
from app.models.learning import LearningItem
from app.models.note import Note
from app.models.post import Post
from app.models.project import Project, ProjectTask
from app.models.todo import Todo
from app.services import agent_service


async def test_workbench_overview_search_and_quick_capture(client, auth_headers, session_factory):
    # 预置跨模块数据
    async with session_factory() as db:
        proj = Project(name="Kora Cloud OS", description="云端个人工作台核心", repo_path="emo-xiaoyu/own", status="active")
        db.add(proj)
        await db.flush()
        db.add(ProjectTask(project_id=proj.id, title="接入 Kora 全局搜索", status="in_progress", priority=2, assignee="me"))
        db.add(ProjectTask(project_id=proj.id, title="旧任务已完成", status="done", priority=1, assignee="me"))
        proj.progress = 50

        db.add(Note(title="Kora 架构思考", content_md="关于云端工作台 Kora 的模块联动笔记", tags=["架构"]))
        db.add(Todo(title="检查 Kora 服务器内存", priority=2, done=False))
        db.add(Todo(title="已完成的旧待办", priority=0, done=True))
        db.add(
            CodingTask(
                project_id=proj.id,
                workspace_path="emo-xiaoyu/own",
                title="实现 Kora Command Palette",
                instruction="增加 Cmd+K 面板",
                status="running",
            )
        )
        db.add(
            LearningItem(
                title="FastAPI 异步与 Kora 调度器",
                summary_md="深入学习 asyncio 定时循环",
                mastery=40,
                flashcards_json=json.dumps(
                    [{"q": "Q1", "a": "A1", "mastered": True}, {"q": "Q2", "a": "A2", "mastered": False}],
                    ensure_ascii=False,
                ),
            )
        )
        db.add(
            Post(
                title="为什么我做 Kora 云端工作台",
                slug="why-kora-workbench",
                summary="个人工作台演进记录",
                content_md="正文内容",
                status="published",
            )
        )
        await db.commit()

    # 1. Overview 聚合
    ov_resp = await client.get("/api/workbench/overview", headers=auth_headers)
    assert ov_resp.status_code == 200
    ov = ov_resp.json()
    assert ov["counts"]["notes"] == 1
    assert ov["counts"]["todos_pending"] == 1
    assert ov["counts"]["todos_total"] == 2
    assert ov["counts"]["projects_active"] == 1
    assert ov["counts"]["project_tasks_open"] == 1
    assert ov["counts"]["coding_running"] == 1
    assert ov["counts"]["learning_total"] == 1
    assert ov["counts"]["flashcards_pending"] == 1
    assert ov["counts"]["posts_published"] == 1
    assert len(ov["urgent_todos"]) == 1
    assert len(ov["active_projects"]) == 1
    assert ov["active_projects"][0]["task_count"] == 2
    assert ov["active_projects"][0]["done_count"] == 1

    # 2. 跨模块搜索
    search_resp = await client.get("/api/workbench/search", params={"q": "Kora"}, headers=auth_headers)
    assert search_resp.status_code == 200
    hits = search_resp.json()
    kinds = {h["kind"] for h in hits}
    assert {"note", "todo", "project", "project_task", "coding", "learning", "post"}.issubset(kinds)

    # 空搜索返回空数组
    empty_resp = await client.get("/api/workbench/search", params={"q": "   "}, headers=auth_headers)
    assert empty_resp.status_code == 200
    assert empty_resp.json() == []

    # 3. Quick Capture 覆盖所有类型
    r_note = await client.post(
        "/api/workbench/quick-capture",
        json={"kind": "note", "title": "速记灵感", "content": "明天写定时复盘"},
        headers=auth_headers,
    )
    assert r_note.status_code == 201
    assert r_note.json()["kind"] == "note"

    r_todo = await client.post(
        "/api/workbench/quick-capture",
        json={"kind": "todo", "title": "配置飞书机器人", "priority": 2},
        headers=auth_headers,
    )
    assert r_todo.status_code == 201
    assert r_todo.json()["kind"] == "todo"

    r_learn = await client.post(
        "/api/workbench/quick-capture",
        json={"kind": "learning", "title": "https://example.com/cron-guide"},
        headers=auth_headers,
    )
    assert r_learn.status_code == 201
    assert r_learn.json()["kind"] == "learning"

    r_pt = await client.post(
        "/api/workbench/quick-capture",
        json={"kind": "project_task", "title": "补写单元测试", "priority": 2},
        headers=auth_headers,
    )
    assert r_pt.status_code == 201
    assert r_pt.json()["kind"] == "project_task"

    r_mem = await client.post(
        "/api/workbench/quick-capture",
        json={"kind": "memory", "content": "回复默认简明扼要", "memory_kind": "preference"},
        headers=auth_headers,
    )
    assert r_mem.status_code == 201
    mem_id = r_mem.json()["id"]

    # 记忆管理 CRUD
    m_list = await client.get("/api/workbench/memories", headers=auth_headers)
    assert m_list.status_code == 200
    assert any(m["id"] == mem_id for m in m_list.json())

    m_del = await client.delete(f"/api/workbench/memories/{mem_id}", headers=auth_headers)
    assert m_del.status_code == 204


async def test_agent_workbench_tools(monkeypatch, session_factory):
    monkeypatch.setattr(agent_service, "SessionLocal", session_factory)

    # 待办工具闭环：create -> list -> complete
    created = await agent_service.create_todo.ainvoke({"title": "测试 Agent 待办", "priority": 2})
    assert "已创建待办" in created
    listed = await agent_service.list_todos.ainvoke({"only_pending": True})
    assert "测试 Agent 待办" in listed
    todo_id = int(created.split("#")[1].split("「")[0])
    completed = await agent_service.complete_todo.ainvoke({"todo_id": todo_id, "done": True})
    assert "已完成" in completed
    listed_after = await agent_service.list_todos.ainvoke({"only_pending": True})
    assert "当前没有未完成的待办" in listed_after

    # 项目 + 看板任务 + 编码派发
    async with session_factory() as db:
        proj = Project(name="DemoApp", repo_path="emo-xiaoyu/demo", status="active")
        db.add(proj)
        await db.commit()
        await db.refresh(proj)
        proj_id = proj.id

    proj_list = await agent_service.list_projects.ainvoke({"only_active": True})
    assert "DemoApp" in proj_list

    task_res = await agent_service.create_project_task.ainvoke(
        {"project_id": proj_id, "title": "开发 Webhook 推送", "assignee": "coding_agent"}
    )
    assert "DemoApp" in task_res
    task_id = int(task_res.split("#")[1].split("「")[0])

    upd_res = await agent_service.update_project_task_status.ainvoke({"task_id": task_id, "status": "done"})
    assert "done" in upd_res

    coding_res = await agent_service.dispatch_coding_task.ainvoke(
        {"title": "实现 Webhook", "instruction": "支持飞书和 Telegram", "project_id": proj_id}
    )
    assert "已派发编码任务" in coding_res
    assert "emo-xiaoyu/demo" in coding_res

    # 学习空间 + 复盘
    learn_res = await agent_service.create_learning_item.ainvoke({"topic_or_url": "SQLAlchemy 2.0 异步最佳实践"})
    assert "已加入学习空间" in learn_res

    digest_res = await agent_service.generate_digest.ainvoke({"kind": "daily", "days": 1})
    assert "已生成复盘报告" in digest_res

    # 长期记忆 remember -> recall -> delete
    rem_res = await agent_service.remember.ainvoke({"content": "每周日 21 点复盘", "kind": "plan"})
    mem_id = int(rem_res.split("#")[1].split("，")[0])
    rec_res = await agent_service.recall_memories.ainvoke({"query": "复盘"})
    assert f"#{mem_id}" in rec_res
    del_res = await agent_service.delete_memory.ainvoke({"memory_id": mem_id})
    assert "已删除长期记忆" in del_res
