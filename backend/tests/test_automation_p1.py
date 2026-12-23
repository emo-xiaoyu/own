"""P1 回归测试：云端自动化调度器、多渠道推送通知、Personal Access Token 鉴权与外部快捷收集。"""

from datetime import datetime, timedelta, timezone

from app.models.todo import Todo
from app.services import notification_service, scheduler_service


async def test_automation_config_masking_and_secret_preservation(client, auth_headers):
    # 默认配置
    r0 = await client.get("/api/automation/config", headers=auth_headers)
    assert r0.status_code == 200
    d0 = r0.json()
    assert d0["notify_channel"] == "none"
    assert d0["webhook_url_set"] is False

    # 保存飞书配置与定时复盘
    r1 = await client.put(
        "/api/automation/config",
        json={
            "daily_digest_enabled": True,
            "daily_digest_hour": 22,
            "weekly_digest_enabled": True,
            "weekly_digest_weekday": 6,
            "weekly_digest_hour": 21,
            "todo_reminder_enabled": True,
            "todo_reminder_hour": 9,
            "notify_on_coding_done": True,
            "notify_channel": "feishu",
            "webhook_url": "https://open.feishu.cn/open-apis/bot/v2/hook/secret-123456",
        },
        headers=auth_headers,
    )
    assert r1.status_code == 200
    d1 = r1.json()
    assert d1["daily_digest_enabled"] is True
    assert d1["webhook_url_set"] is True
    assert "secret-123456" not in d1["webhook_url_masked"]

    # 再次保存时不传 webhook_url，应保留原密钥
    r2 = await client.put(
        "/api/automation/config",
        json={
            "daily_digest_enabled": True,
            "daily_digest_hour": 23,
            "weekly_digest_enabled": False,
            "weekly_digest_weekday": 6,
            "weekly_digest_hour": 21,
            "todo_reminder_enabled": True,
            "todo_reminder_hour": 8,
            "notify_on_coding_done": True,
            "notify_channel": "feishu",
        },
        headers=auth_headers,
    )
    assert r2.status_code == 200
    assert r2.json()["webhook_url_set"] is True
    assert r2.json()["daily_digest_hour"] == 23


async def test_notification_channels_and_scheduler_idempotency(
    client, auth_headers, session_factory, monkeypatch
):
    sent_requests: list[tuple[str, dict]] = []

    class FakeResp:
        status_code = 200

        def raise_for_status(self):
            return None

    class FakeClient:
        def __init__(self, *args, **kwargs):
            pass

        async def __aenter__(self):
            return self

        async def __aexit__(self, *args):
            return False

        async def post(self, url: str, json: dict):
            sent_requests.append((url, json))
            return FakeResp()

    monkeypatch.setattr(notification_service.httpx, "AsyncClient", FakeClient)

    # 配置通用 Webhook + 开启全部定时任务
    await client.put(
        "/api/automation/config",
        json={
            "daily_digest_enabled": True,
            "daily_digest_hour": 22,
            "weekly_digest_enabled": True,
            "weekly_digest_weekday": 6,  # 周日
            "weekly_digest_hour": 21,
            "todo_reminder_enabled": True,
            "todo_reminder_hour": 9,
            "notify_on_coding_done": True,
            "notify_channel": "webhook",
            "webhook_url": "https://hooks.example.com/kora",
        },
        headers=auth_headers,
    )

    # 测试推送接口
    test_resp = await client.post("/api/automation/test-notify", headers=auth_headers)
    assert test_resp.status_code == 200
    assert test_resp.json()["ok"] is True
    assert len(sent_requests) == 1
    assert sent_requests[0][0] == "https://hooks.example.com/kora"
    assert sent_requests[0][1]["event"] == "kora.test"

    # 预置一条高优待办
    async with session_factory() as db:
        db.add(
            Todo(
                title="上线 Kora 云端自动化",
                priority=2,
                due_date=datetime.now(timezone.utc) + timedelta(hours=3),
                done=False,
            )
        )
        await db.commit()

    # 模拟周日 22:05（北京时间）执行调度 tick：三项任务都应触发
    bj_sunday_night = datetime(2026, 12, 27, 22, 5, tzinfo=scheduler_service.BJ_TZ)
    async with session_factory() as db:
        triggered_1 = await scheduler_service.run_tick(db, now_bj=bj_sunday_night)
    assert set(triggered_1) == {"daily_digest", "weekly_digest", "todo_reminder"}

    # 同一天再次 tick：幂等去重，不再重复触发
    async with session_factory() as db:
        triggered_2 = await scheduler_service.run_tick(db, now_bj=bj_sunday_night)
    assert triggered_2 == []

    # 手动触发接口（run-now）
    run_resp = await client.post(
        "/api/automation/run-now", json={"job": "todo_reminder"}, headers=auth_headers
    )
    assert run_resp.status_code == 200
    assert run_resp.json()["job"] == "todo_reminder"
    assert run_resp.json()["notify"]["ok"] is True


async def test_personal_access_token_and_external_capture(client, auth_headers):
    # 1. 创建 PAT
    c_resp = await client.post(
        "/api/automation/tokens",
        json={"name": "iPhone 快捷指令", "scopes": "capture,read"},
        headers=auth_headers,
    )
    assert c_resp.status_code == 201
    created = c_resp.json()
    raw_token = created["token"]
    token_id = created["id"]
    assert raw_token.startswith("kora_pat_")

    # 2. 用 Bearer PAT 调用外部速记接口
    cap1 = await client.post(
        "/api/automation/capture",
        json={"kind": "note", "text": "通过 iOS 快捷指令收集的一条云端闪念"},
        headers={"Authorization": f"Bearer {raw_token}"},
    )
    assert cap1.status_code == 201
    assert cap1.json()["kind"] == "note"

    # 3. 用 X-API-Key Header 调用外部速记接口建待办
    cap2 = await client.post(
        "/api/automation/capture",
        json={"kind": "todo", "text": "买服务器域名续费", "priority": 2},
        headers={"X-API-Key": raw_token},
    )
    assert cap2.status_code == 201
    assert cap2.json()["kind"] == "todo"

    # 4. 列表里能看到 last_used_at 已记录，且不泄露明文 token
    list_resp = await client.get("/api/automation/tokens", headers=auth_headers)
    assert list_resp.status_code == 200
    tokens = list_resp.json()
    assert len(tokens) == 1
    assert "token" not in tokens[0]
    assert tokens[0]["last_used_at"] is not None

    # 5. 吊销后立刻失效
    del_resp = await client.delete(f"/api/automation/tokens/{token_id}", headers=auth_headers)
    assert del_resp.status_code == 204

    cap3 = await client.post(
        "/api/automation/capture",
        json={"kind": "note", "text": "已吊销的 token 不应成功"},
        headers={"X-API-Key": raw_token},
    )
    assert cap3.status_code == 401
