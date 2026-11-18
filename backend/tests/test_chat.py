async def _make_session(client, headers):
    resp = await client.post("/api/chat/sessions", headers=headers)
    assert resp.status_code == 201
    return resp.json()


async def test_session_lifecycle(client, auth_headers):
    session = await _make_session(client, auth_headers)
    assert session["title"] == "新对话"

    resp = await client.get("/api/chat/sessions", headers=auth_headers)
    assert len(resp.json()) == 1

    resp = await client.get(f"/api/chat/sessions/{session['id']}/messages", headers=auth_headers)
    assert resp.json() == []

    resp = await client.delete(f"/api/chat/sessions/{session['id']}", headers=auth_headers)
    assert resp.status_code == 204


async def test_chat_requires_auth(client):
    resp = await client.get("/api/chat/sessions")
    assert resp.status_code == 401


async def test_completions_without_api_key_returns_error_event(client, auth_headers):
    """未配置 OPENAI_API_KEY 时，SSE 应返回可读的错误事件而不是 500。"""
    session = await _make_session(client, auth_headers)
    resp = await client.post(
        f"/api/chat/sessions/{session['id']}/completions",
        json={"content": "你好"},
        headers=auth_headers,
    )
    assert resp.status_code == 200
    assert resp.text.startswith("data: ")
    assert '"error"' in resp.text

    # 用户消息已落库
    resp = await client.get(
        f"/api/chat/sessions/{session['id']}/messages", headers=auth_headers
    )
    messages = resp.json()
    assert len(messages) == 1
    assert messages[0]["role"] == "user"
    # 首条消息自动作为会话标题
    resp = await client.get("/api/chat/sessions", headers=auth_headers)
    assert resp.json()[0]["title"] == "你好"


async def test_completions_missing_session_404(client, auth_headers):
    resp = await client.post(
        "/api/chat/sessions/999/completions",
        json={"content": "你好"},
        headers=auth_headers,
    )
    assert resp.status_code == 404


async def test_ai_status(client, auth_headers):
    resp = await client.get("/api/ai/status", headers=auth_headers)
    assert resp.status_code == 200
    assert resp.json()["configured"] is False
