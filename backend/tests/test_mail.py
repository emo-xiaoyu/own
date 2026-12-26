"""统一邮箱中心（Unified Mail Center）自动化测试套件：
覆盖 Fernet 凭证加密、主流邮箱预设、网易 IMAP ID 握手与 GB18030 解析、SMTP 回复线程、
Google Gmail OAuth2、Microsoft Graph OAuth2、AI 提炼、转待办/RAG 笔记、全局搜索与 Bot 工具。
"""

from __future__ import annotations

import base64
from datetime import datetime, timedelta, timezone
from email.header import Header
from email.mime.application import MIMEApplication
from email.mime.multipart import MIMEMultipart
from email.mime.text import MIMEText
from urllib.parse import parse_qs, urlparse

import httpx
from sqlalchemy import select

from app.models.mail import MailAccount, MailMessage
from app.services import agent_service, mail_service


def _build_gb18030_rfc822_email() -> bytes:
    msg = MIMEMultipart()
    msg["Subject"] = str(Header("【网易通知】Q4 云端架构评审纪要", "gb18030"))
    sender_disp = str(Header("张工", "gb18030"))
    msg["From"] = f"{sender_disp} <zhang@163.com>"
    msg["To"] = "me@163.com"
    msg["Date"] = "Fri, 25 Dec 2026 10:30:00 +0800"
    msg["Message-ID"] = "<netease-msg-001@163.com>"

    text_part = MIMEText("请在周五 18:00 前确认云端数据库备份方案并回复审批意见。", "plain", "gb18030")
    msg.attach(text_part)

    att = MIMEApplication(b"PDF-BINARY-CONTENT", _subtype="pdf")
    att.add_header(
        "Content-Disposition",
        "attachment",
        filename=("gb18030", "", "架构评审方案.pdf"),
    )
    msg.attach(att)
    return msg.as_bytes()


def test_fernet_encryption_and_provider_detection():
    secret = "qq-auth-code-abcd-1234-efgh-5678"
    token = mail_service.encrypt_secret(secret)
    assert token != secret
    assert mail_service.decrypt_secret(token) == secret
    assert mail_service.decrypt_secret("tampered-invalid-token") == ""
    assert mail_service.encrypt_secret("") == ""

    assert mail_service.detect_provider_by_email("alice@gmail.com") == "gmail"
    assert mail_service.detect_provider_by_email("10001@qq.com") == "qq"
    assert mail_service.detect_provider_by_email("dev@foxmail.com") == "qq"
    assert mail_service.detect_provider_by_email("ops@163.com") == "netease_163"
    assert mail_service.detect_provider_by_email("ops@126.com") == "netease_126"
    assert mail_service.detect_provider_by_email("user@outlook.com") == "outlook"
    assert mail_service.detect_provider_by_email("user@hotmail.com") == "outlook"
    assert mail_service.detect_provider_by_email("user@icloud.com") == "icloud"
    assert mail_service.detect_provider_by_email("cto@corp.example.cn") == "custom"


async def test_netease_imap_sync_smtp_reply_and_workbench_loop(
    client, auth_headers, session_factory, monkeypatch
):
    # 1. 获取预设列表
    presets_resp = await client.get("/api/mail/presets", headers=auth_headers)
    assert presets_resp.status_code == 200
    preset_keys = {p["key"] for p in presets_resp.json()}
    assert {"gmail", "qq", "netease_163", "netease_126", "outlook", "icloud", "custom"} <= preset_keys

    # 2. 创建网易 163 邮箱账号，校验密码在数据库中已加密且响应绝不泄露明文
    raw_auth_code = "NE163SECRET998877"
    acc_resp = await client.post(
        "/api/mail/accounts",
        headers=auth_headers,
        json={
            "email_address": "me@163.com",
            "display_name": "主力 163 邮箱",
            "password": raw_auth_code,
        },
    )
    assert acc_resp.status_code == 201
    acc_json = acc_resp.json()
    acc_id = acc_json["id"]
    assert acc_json["provider"] == "netease_163"
    assert acc_json["imap_host"] == "imap.163.com"
    assert acc_json["smtp_host"] == "smtp.163.com"
    assert acc_json["password_set"] is True
    assert raw_auth_code not in acc_resp.text

    async with session_factory() as db:
        db_acc = await db.get(MailAccount, acc_id)
        assert db_acc is not None
        assert db_acc.encrypted_password != raw_auth_code
        assert mail_service.decrypt_secret(db_acc.encrypted_password) == raw_auth_code

    # 3. Mock IMAP4_SSL：验证网易 RFC 2971 IMAP ID 握手、GB18030 解码及幂等去重
    imap_calls: list[str] = []
    raw_mail = _build_gb18030_rfc822_email()

    class FakeIMAP4SSL:
        def __init__(self, host, port, ssl_context=None, timeout=20.0):
            self.host = host
            self.port = port

        def login(self, user, pwd):
            assert user == "me@163.com"
            assert pwd == raw_auth_code
            imap_calls.append("LOGIN")
            return "OK", [b"Logged in"]

        def _simple_command(self, name, *args):
            imap_calls.append(f"CMD:{name}")
            return "OK", [b"ID accepted"]

        def select(self, mailbox="INBOX", readonly=False):
            # 网易要求 ID 必须在 LOGIN 后、SELECT INBOX 前发送
            assert "CMD:ID" in imap_calls
            imap_calls.append(f"SELECT:{mailbox}")
            return "OK", [b"1"]

        def uid(self, command, *args):
            if command == "SEARCH":
                return "OK", [b"101"]
            if command == "FETCH":
                uid = args[0]
                assert uid == "101"
                return "OK", [(b"1 (UID 101 FLAGS (\\Flagged) BODY[] {512}", raw_mail), b")"]
            return "BAD", []

        def logout(self):
            return "BYE", [b"Logout"]

    sent_smtp_messages = []

    class FakeSMTPSSL:
        def __init__(self, host, port, context=None, timeout=20.0):
            self.host = host
            self.port = port

        def login(self, user, pwd):
            assert user == "me@163.com"
            assert pwd == raw_auth_code

        def send_message(self, mime_msg, from_addr=None, to_addrs=None):
            sent_smtp_messages.append((mime_msg, from_addr, to_addrs))

        def quit(self):
            pass

    monkeypatch.setattr(mail_service.imaplib, "IMAP4_SSL", FakeIMAP4SSL)
    monkeypatch.setattr(mail_service.smtplib, "SMTP_SSL", FakeSMTPSSL)

    # 连通性测试
    test_resp = await client.post(f"/api/mail/accounts/{acc_id}/test", headers=auth_headers)
    assert test_resp.status_code == 200
    assert test_resp.json()["ok"] is True
    assert test_resp.json()["smtp_verified"] is True

    # 执行首次同步
    sync_resp = await client.post("/api/mail/sync", headers=auth_headers, json={"limit": 20})
    assert sync_resp.status_code == 200
    assert sync_resp.json()["total_fetched"] == 1

    # 再次同步验证幂等不重复入库
    sync_again = await client.post("/api/mail/sync", headers=auth_headers, json={"limit": 20})
    assert sync_again.status_code == 200
    assert sync_again.json()["total_fetched"] == 0

    # 查询聚合收件箱
    msgs_resp = await client.get("/api/mail/messages", headers=auth_headers)
    assert msgs_resp.status_code == 200
    msgs = msgs_resp.json()
    assert len(msgs) == 1
    msg_id = msgs[0]["id"]
    assert msgs[0]["subject"] == "【网易通知】Q4 云端架构评审纪要"
    assert msgs[0]["sender_name"] == "张工"
    assert msgs[0]["is_read"] is False
    assert msgs[0]["is_starred"] is True
    assert msgs[0]["has_attachments"] is True

    # 获取详情（自动标记已读 + 返回附件元数据）
    detail_resp = await client.get(f"/api/mail/messages/{msg_id}", headers=auth_headers)
    assert detail_resp.status_code == 200
    detail = detail_resp.json()
    assert detail["is_read"] is True
    assert "数据库备份方案" in detail["body_text"]
    assert detail["attachments"][0]["filename"] == "架构评审方案.pdf"

    # 4. AI 提炼 + 一键转待办 + 一键归档 RAG 笔记
    triage_resp = await client.post(f"/api/mail/messages/{msg_id}/ai-triage", headers=auth_headers)
    assert triage_resp.status_code == 200
    assert "核心摘要" in triage_resp.json()["ai_summary"]

    todo_resp = await client.post(
        f"/api/mail/messages/{msg_id}/to-todo", headers=auth_headers, json={"priority": 2}
    )
    assert todo_resp.status_code == 200
    assert todo_resp.json()["todo_id"] > 0

    note_resp = await client.post(f"/api/mail/messages/{msg_id}/to-note", headers=auth_headers)
    assert note_resp.status_code == 200
    assert note_resp.json()["note_id"] > 0

    # 5. 回复该邮件（校验 In-Reply-To / References 线程头与 SENT 落库）
    reply_resp = await client.post(
        "/api/mail/send",
        headers=auth_headers,
        json={
            "account_id": acc_id,
            "to": "zhang@163.com",
            "subject": "Re: 【网易通知】Q4 云端架构评审纪要",
            "body_text": "收到，备份方案已确认通过。",
            "reply_to_message_id": msg_id,
        },
    )
    assert reply_resp.status_code == 201
    assert len(sent_smtp_messages) == 1
    outbound_mime, from_addr, rcpts = sent_smtp_messages[0]
    assert from_addr == "me@163.com"
    assert rcpts == ["zhang@163.com"]
    assert outbound_mime["In-Reply-To"] == "<netease-msg-001@163.com>"
    assert outbound_mime["References"] == "<netease-msg-001@163.com>"

    # 6. 验证全局搜索、总览、脱敏备份导出与 Kora Bot 邮件工具
    search_resp = await client.get(
        "/api/workbench/search", params={"q": "架构评审"}, headers=auth_headers
    )
    assert search_resp.status_code == 200
    kinds = {h["kind"] for h in search_resp.json()}
    assert "mail" in kinds

    ov_resp = await client.get("/api/workbench/overview", headers=auth_headers)
    assert ov_resp.status_code == 200
    assert ov_resp.json()["counts"]["mail_accounts"] == 1

    exp_resp = await client.get(
        "/api/workbench/export", params={"format": "json"}, headers=auth_headers
    )
    assert exp_resp.status_code == 200
    assert raw_auth_code not in exp_resp.text
    assert len(exp_resp.json()["mail_accounts"]) == 1
    assert len(exp_resp.json()["mail_messages"]) == 2  # 1 INBOX + 1 SENT

    monkeypatch.setattr(agent_service, "SessionLocal", session_factory)
    bot_list = await agent_service.list_recent_emails.ainvoke(
        {"unread_only": False, "query": "架构评审", "limit": 5}
    )
    assert "Q4 云端架构评审纪要" in bot_list
    bot_sync = await agent_service.sync_mailboxes.ainvoke({"limit": 10})
    assert "me@163.com" in bot_sync


async def test_google_and_microsoft_oauth2_flows(
    client, auth_headers, session_factory, monkeypatch
):
    # 1. 创建 Google Gmail OAuth 2.0 账号与 Microsoft Outlook OAuth 2.0 账号
    g_resp = await client.post(
        "/api/mail/accounts",
        headers=auth_headers,
        json={
            "email_address": "dev@gmail.com",
            "provider": "gmail",
            "auth_type": "oauth_google",
            "oauth_client_id": "google-client-id.apps.googleusercontent.com",
            "oauth_client_secret": "google-top-secret",
            "proxy_url": "http://127.0.0.1:7890",
        },
    )
    assert g_resp.status_code == 201
    g_id = g_resp.json()["id"]
    assert g_resp.json()["oauth_connected"] is False
    assert "google-top-secret" not in g_resp.text

    ms_resp = await client.post(
        "/api/mail/accounts",
        headers=auth_headers,
        json={
            "email_address": "pm@outlook.com",
            "provider": "outlook",
            "auth_type": "oauth_microsoft",
            "oauth_client_id": "ms-azure-client-id",
            "oauth_client_secret": "ms-azure-secret",
        },
    )
    assert ms_resp.status_code == 201
    ms_id = ms_resp.json()["id"]

    # 2. 生成授权链接并校验签名 state
    g_url_resp = await client.get(
        f"/api/mail/accounts/{g_id}/oauth-url",
        params={"redirect_uri": "http://localhost:5173/api/mail/oauth/callback"},
        headers=auth_headers,
    )
    assert g_url_resp.status_code == 200
    g_auth_url = g_url_resp.json()["authorize_url"]
    assert g_auth_url.startswith("https://accounts.google.com/o/oauth2/v2/auth?")
    g_state = parse_qs(urlparse(g_auth_url).query)["state"][0]

    ms_url_resp = await client.get(
        f"/api/mail/accounts/{ms_id}/oauth-url",
        params={"redirect_uri": "http://localhost:5173/api/mail/oauth/callback"},
        headers=auth_headers,
    )
    assert ms_url_resp.status_code == 200
    ms_auth_url = ms_url_resp.json()["authorize_url"]
    assert ms_auth_url.startswith("https://login.microsoftonline.com/common/oauth2/v2.0/authorize?")
    ms_state = parse_qs(urlparse(ms_auth_url).query)["state"][0]

    # 3. Mock Google OAuth Token + Gmail REST API + Microsoft Token + Graph API
    gmail_raw_msg = (
        b"From: Google Cloud <noreply@google.com>\r\n"
        b"To: dev@gmail.com\r\n"
        b"Subject: Vertex AI Quota Approved\r\n"
        b"Message-ID: <gcp-quota-1@google.com>\r\n\r\n"
        b"Your Google Cloud quota request has been approved."
    )
    gmail_raw_b64 = base64.urlsafe_b64encode(gmail_raw_msg).decode("ascii").rstrip("=")

    sent_payloads: list[tuple[str, dict]] = []

    def mock_handler(request: httpx.Request) -> httpx.Response:
        url = str(request.url)
        if url == "https://oauth2.googleapis.com/token":
            body = request.content.decode("utf-8")
            if "grant_type=refresh_token" in body:
                return httpx.Response(200, json={"access_token": "ya29.refreshed", "expires_in": 3600})
            return httpx.Response(
                200,
                json={
                    "access_token": "ya29.initial",
                    "refresh_token": "1//google-refresh-token",
                    "expires_in": 3600,
                },
            )
        if url.endswith("/oauth2/v2.0/token"):
            return httpx.Response(
                200,
                json={
                    "access_token": "EwB.ms-access",
                    "refresh_token": "M.ms-refresh",
                    "expires_in": 3600,
                },
            )
        if url.startswith("https://gmail.googleapis.com/gmail/v1/users/me/messages/send"):
            sent_payloads.append(("gmail", dict(request.headers)))
            return httpx.Response(200, json={"id": "g-sent-1"})
        if url.startswith("https://gmail.googleapis.com/gmail/v1/users/me/messages/gmsg-1"):
            return httpx.Response(
                200,
                json={
                    "id": "gmsg-1",
                    "labelIds": ["INBOX", "UNREAD", "STARRED"],
                    "raw": gmail_raw_b64,
                },
            )
        if url.startswith("https://gmail.googleapis.com/gmail/v1/users/me/messages"):
            assert request.headers["Authorization"] == "Bearer ya29.refreshed"
            return httpx.Response(200, json={"messages": [{"id": "gmsg-1"}]})
        if url.startswith("https://graph.microsoft.com/v1.0/me/mailFolders/inbox/messages"):
            return httpx.Response(
                200,
                json={
                    "value": [
                        {
                            "id": "ms-msg-1",
                            "internetMessageId": "<outlook-1@microsoft.com>",
                            "subject": "Microsoft 365 Sprint Sync",
                            "bodyPreview": "Sprint planning starts at 10:00 AM.",
                            "body": {
                                "contentType": "html",
                                "content": "<p>Sprint planning starts at <b>10:00 AM</b>.</p>",
                            },
                            "from": {
                                "emailAddress": {"name": "Alex Chen", "address": "alex@outlook.com"}
                            },
                            "toRecipients": [
                                {"emailAddress": {"name": "PM", "address": "pm@outlook.com"}}
                            ],
                            "isRead": False,
                            "flag": {"flagStatus": "notFlagged"},
                            "hasAttachments": False,
                            "receivedDateTime": "2026-12-25T09:00:00Z",
                        }
                    ]
                },
            )
        if url == "https://graph.microsoft.com/v1.0/me/sendMail":
            sent_payloads.append(("microsoft", dict(request.headers)))
            return httpx.Response(202)
        return httpx.Response(404, text=f"Unhandled mock URL: {url}")

    mock_transport = httpx.MockTransport(mock_handler)
    real_async_client = httpx.AsyncClient

    def patched_async_client(*args, **kwargs):
        kwargs.pop("proxy", None)
        kwargs["transport"] = mock_transport
        return real_async_client(*args, **kwargs)

    monkeypatch.setattr(mail_service.httpx, "AsyncClient", patched_async_client)

    # 4. 完成 Google 与 Microsoft OAuth 回调换取令牌
    cb_g = await client.get(
        "/api/mail/oauth/callback",
        params={"code": "g-code-123", "state": g_state, "format": "json"},
    )
    assert cb_g.status_code == 200
    assert cb_g.json()["ok"] is True

    cb_ms = await client.get(
        "/api/mail/oauth/callback",
        params={"code": "ms-code-456", "state": ms_state, "format": "json"},
    )
    assert cb_ms.status_code == 200

    # 模拟 Google access_token 已过期，验证同步时自动走 refresh_token 续期
    async with session_factory() as db:
        g_acc = await db.get(MailAccount, g_id)
        assert g_acc is not None
        g_acc.token_expires_at = datetime.now(timezone.utc) - timedelta(minutes=5)
        await db.commit()

    # 5. 一键同步两个 OAuth 邮箱账号
    sync_all = await client.post("/api/mail/sync", headers=auth_headers)
    assert sync_all.status_code == 200
    assert sync_all.json()["synced_accounts"] == 2
    assert sync_all.json()["total_fetched"] == 2

    all_msgs = (await client.get("/api/mail/messages", headers=auth_headers)).json()
    subjects = {m["subject"] for m in all_msgs}
    assert "Vertex AI Quota Approved" in subjects
    assert "Microsoft 365 Sprint Sync" in subjects

    # 6. 验证通过 Gmail API 与 Microsoft Graph API 发信
    g_send = await client.post(
        "/api/mail/send",
        headers=auth_headers,
        json={
            "account_id": g_id,
            "to": "teammate@gmail.com",
            "subject": "Gmail OAuth Send Test",
            "body_text": "Sent via Gmail REST API.",
        },
    )
    assert g_send.status_code == 201

    ms_send = await client.post(
        "/api/mail/send",
        headers=auth_headers,
        json={
            "account_id": ms_id,
            "to": "alex@outlook.com",
            "subject": "Graph OAuth Send Test",
            "body_text": "Sent via Microsoft Graph API.",
        },
    )
    assert ms_send.status_code == 201
    assert [p[0] for p in sent_payloads] == ["gmail", "microsoft"]

    # 7. 删除账号时级联清理缓存邮件
    del_g = await client.delete(f"/api/mail/accounts/{g_id}", headers=auth_headers)
    assert del_g.status_code == 204
    async with session_factory() as db:
        rem = (
            await db.scalars(select(MailMessage).where(MailMessage.account_id == g_id))
        ).all()
        assert rem == []
