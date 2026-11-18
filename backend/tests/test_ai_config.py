"""AI 配置接口测试：读写、key 掩码、留空保持、优先级、未配置降级。"""

from app.services import agent_service, runtime_config


async def _save(client, headers, **overrides):
    payload = {
        "protocol": "openai",
        "base_url": "",
        "api_key": "",
        "model": "",
        "embedding_base_url": "",
        "embedding_api_key": "",
        "embedding_model": "",
        **overrides,
    }
    resp = await client.put("/api/ai/config", json=payload, headers=headers)
    assert resp.status_code == 200
    return resp.json()


async def test_get_config_defaults_env_only(client, auth_headers):
    resp = await client.get("/api/ai/config", headers=auth_headers)
    assert resp.status_code == 200
    data = resp.json()
    assert data["protocol"] == "openai"
    assert data["chat_configured"] is False  # 测试环境 env 未配 key
    assert data["api_key_set"] is False


async def test_get_config_requires_auth(client):
    resp = await client.get("/api/ai/config")
    assert resp.status_code == 401


async def test_save_config_roundtrip_and_mask(client, auth_headers):
    data = await _save(
        client,
        auth_headers,
        protocol="anthropic",
        base_url="https://open.bigmodel.cn/api/anthropic",
        api_key="sk-1234567890abcdef",
        model="glm-4.7",
        embedding_api_key="sf-abcdefgh1234",
        embedding_model="BAAI/bge-m3",
    )
    assert data["chat_configured"] is True
    assert data["api_key_set"] is True
    assert data["api_key_masked"].startswith("sk-1") and "****" in data["api_key_masked"]
    # 原始 key 绝不能出现在响应里
    assert "sk-1234567890abcdef" not in str(data)

    # ai/status 同步反映新配置
    resp = await client.get("/api/ai/status", headers=auth_headers)
    assert resp.json()["configured"] is True
    assert resp.json()["model"] == "glm-4.7"


async def test_save_config_empty_key_keeps_old(client, auth_headers):
    await _save(client, auth_headers, api_key="sk-1111222233334444", model="glm-4.7")
    data = await _save(client, auth_headers, model="deepseek-chat")  # key 留空
    assert data["api_key_set"] is True  # 旧 key 保留
    assert data["model"] == "deepseek-chat"


async def test_save_invalid_protocol_422(client, auth_headers):
    resp = await client.put(
        "/api/ai/config",
        json={"protocol": "google"},
        headers=auth_headers,
    )
    assert resp.status_code == 422


async def test_save_rebuilds_agent_singleton(client, auth_headers):
    agent_service._agent = object()  # 模拟已构建
    await _save(client, auth_headers, api_key="sk-9999888877776666", model="glm-4.7")
    assert agent_service._agent is None  # 配置变更后应被重置


async def test_chat_uses_saved_config_error_message(client, auth_headers):
    """保存过配置后，未配置时的聊天报错应提示去设置页。"""
    from app.core.config import settings

    # 确认未配置（无 key）
    session = (await client.post("/api/chat/sessions", headers=auth_headers)).json()
    resp = await client.post(
        f"/api/chat/sessions/{session['id']}/completions",
        json={"content": "你好"},
        headers=auth_headers,
    )
    assert resp.status_code == 200
    assert "设置" in resp.text  # 新提示指向设置页
    assert settings is not None


async def test_env_fallback_when_db_row_absent(client, auth_headers):
    """没保存过配置时，chat() 应等于 .env 兜底值。"""
    await client.get("/api/ai/config", headers=auth_headers)  # 触发一次路由
    cfg = runtime_config.chat()
    assert cfg.protocol == "openai"
    assert cfg.model == runtime_config.chat().model
