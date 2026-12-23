"""P2 & P3 回归测试：云端中转站 Vault、看板派发编码、学习空间间隔重复/转存 RAG、媒体鉴权、登录限流与全量导出。"""

import io
import json
import zipfile

from app.api import media as media_api
from app.models.learning import LearningItem
from app.models.project import Project, ProjectTask


async def test_cloud_vault_lifecycle_and_global_search(client, auth_headers):
    # 1. 创建跨设备剪贴板 & 书签
    r_clip = await client.post(
        "/api/vault/clips",
        json={"kind": "clip", "title": "SSH 常用命令", "content_text": "docker compose logs -f backend"},
        headers=auth_headers,
    )
    assert r_clip.status_code == 201
    clip = r_clip.json()
    assert clip["kind"] == "clip"

    # 2. 上传私有文本文件
    r_up = await client.post(
        "/api/vault/upload?filename=spec.md",
        content=b"# Vault Spec\nCloud personal workbench notes",
        headers={**auth_headers, "Content-Type": "text/markdown"},
    )
    assert r_up.status_code == 201
    file_item = r_up.json()
    assert file_item["file_name"] == "spec.md"
    assert "Vault Spec" in file_item["content_text"]

    # 3. 私有文件下载鉴权：无凭证 401，带 ?token= 或 Header 200
    unauth_dl = await client.get(file_item["download_url"])
    assert unauth_dl.status_code == 401

    jwt_raw = auth_headers["Authorization"].split(" ", 1)[1]
    query_dl = await client.get(f"{file_item['download_url']}?token={jwt_raw}")
    assert query_dl.status_code == 200
    assert b"Vault Spec" in query_dl.content

    # 4. 纳入全局搜索
    sr = await client.get("/api/workbench/search", params={"q": "Vault Spec"}, headers=auth_headers)
    assert sr.status_code == 200
    assert any(h["kind"] == "vault" and h["id"] == file_item["id"] for h in sr.json())

    # 5. 一键沉淀为 RAG 笔记
    to_note = await client.post(f"/api/vault/{file_item['id']}/to-note", headers=auth_headers)
    assert to_note.status_code == 200
    assert to_note.json()["note_id"] > 0

    # 6. 置顶与删除
    pin = await client.patch(f"/api/vault/{clip['id']}", json={"pinned": True}, headers=auth_headers)
    assert pin.status_code == 200
    assert pin.json()["pinned"] is True

    d1 = await client.delete(f"/api/vault/{file_item['id']}", headers=auth_headers)
    assert d1.status_code == 204


async def test_kanban_dispatch_coding_and_learning_review_to_note(client, auth_headers, session_factory):
    # 1. 项目看板任务一键派发给编码 Agent
    async with session_factory() as db:
        proj = Project(name="Kora Core", repo_path="emo-xiaoyu/own", status="active")
        db.add(proj)
        await db.flush()
        task = ProjectTask(project_id=proj.id, title="实现数据导出接口", status="backlog", assignee="me")
        db.add(task)
        await db.commit()
        await db.refresh(task)
        proj_id, task_id = proj.id, task.id

    disp = await client.post(f"/api/projects/tasks/{task_id}/dispatch-coding", headers=auth_headers)
    assert disp.status_code == 201
    data = disp.json()
    assert data["workspace_path"] == "emo-xiaoyu/own"
    assert data["coding_task_id"] > 0

    tasks_resp = await client.get(f"/api/projects/{proj_id}/tasks", headers=auth_headers)
    assert tasks_resp.status_code == 200
    updated_task = next(t for t in tasks_resp.json() if t["id"] == task_id)
    assert updated_task["assignee"] == "coding_agent"
    assert updated_task["status"] == "in_progress"

    # 2. 学习空间间隔重复复习 + 一键沉淀为 RAG 笔记
    async with session_factory() as db:
        item = LearningItem(
            title="PostgreSQL pgvector 索引",
            summary_md="## HNSW 与 IVFFlat 对比\nHNSW 查询更快。",
            flashcards_json=json.dumps(
                [{"q": "HNSW 优点?", "a": "高召回低延迟", "mastered": False}],
                ensure_ascii=False,
            ),
            tags_json=json.dumps(["数据库", "RAG"], ensure_ascii=False),
        )
        db.add(item)
        await db.commit()
        await db.refresh(item)
        item_id = item.id

    rev1 = await client.post(
        f"/api/learning/{item_id}/review-card",
        json={"card_index": 0, "rating": "good"},
        headers=auth_headers,
    )
    assert rev1.status_code == 200
    card = rev1.json()["flashcards"][0]
    assert card["mastered"] is True
    assert card["interval_days"] == 1
    assert card["next_review_at"] != ""

    rev2 = await client.post(
        f"/api/learning/{item_id}/review-card",
        json={"card_index": 0, "rating": "again"},
        headers=auth_headers,
    )
    assert rev2.status_code == 200
    assert rev2.json()["flashcards"][0]["mastered"] is False
    assert rev2.json()["flashcards"][0]["interval_days"] == 0

    note_res = await client.post(f"/api/learning/{item_id}/to-note", headers=auth_headers)
    assert note_res.status_code == 200
    assert "pgvector" in note_res.json()["title"]


async def test_p3_media_auth_login_ratelimit_and_full_backup_export(
    client, auth_headers, seeded_user, tmp_path, monkeypatch
):
    # 1. P3 私有媒体文件必须鉴权
    test_file = tmp_path / "secret.png"
    test_file.write_bytes(b"PNG-PRIVATE-BYTES")
    monkeypatch.setattr(media_api, "OUTPUT_DIR", tmp_path)

    r_no_auth = await client.get("/api/media/files/outputs/secret.png")
    assert r_no_auth.status_code == 401

    jwt_raw = auth_headers["Authorization"].split(" ", 1)[1]
    r_ok = await client.get(f"/api/media/files/outputs/secret.png?token={jwt_raw}")
    assert r_ok.status_code == 200
    assert r_ok.content == b"PNG-PRIVATE-BYTES"

    # 2. P3 全量数据导出（JSON + Zip）
    await client.post(
        "/api/workbench/quick-capture",
        json={"kind": "note", "title": "重要备份测试笔记", "content": "数据主权属于自己"},
        headers=auth_headers,
    )

    exp_json = await client.get("/api/workbench/export?format=json", headers=auth_headers)
    assert exp_json.status_code == 200
    parsed = exp_json.json()
    assert parsed["version"] == "kora-backup-v1"
    assert any(n["title"] == "重要备份测试笔记" for n in parsed["notes"])
    assert "password_hash" not in exp_json.text
    assert "token_hash" not in exp_json.text

    exp_zip = await client.get(f"/api/workbench/export?format=zip&token={jwt_raw}")
    assert exp_zip.status_code == 200
    with zipfile.ZipFile(io.BytesIO(exp_zip.content), "r") as zf:
        names = zf.namelist()
        assert "backup.json" in names
        assert any(name.startswith("notes/") and name.endswith(".md") for name in names)

    # 3. P3 登录防爆破限流（连续 8 次错误后第 9 次返回 429）
    for _ in range(8):
        bad = await client.post(
            "/api/auth/login", json={"username": "admin", "password": "wrong-password"}
        )
        assert bad.status_code == 401

    blocked = await client.post(
        "/api/auth/login", json={"username": "admin", "password": "wrong-password"}
    )
    assert blocked.status_code == 429
