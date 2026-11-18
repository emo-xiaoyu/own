"""AI 配置接口：设置页读写运行时配置（存库，优先于 .env）+ 连接测试。"""

from fastapi import APIRouter, Depends
from sqlalchemy.ext.asyncio import AsyncSession

from app.core.deps import get_current_user
from app.db.session import get_db
from app.models.ai_config import AIConfig
from app.models.user import User
from app.schemas.chat import AIConfigIn, AIConfigOut, AITestOut
from app.services import agent_service, runtime_config

router = APIRouter(prefix="/ai", tags=["ai"])


def _mask(key: str) -> str:
    if not key:
        return ""
    if len(key) <= 8:
        return "****"
    return f"{key[:4]}****{key[-4:]}"


def _config_out() -> AIConfigOut:
    chat = runtime_config.chat()
    emb = runtime_config.embedding()
    return AIConfigOut(
        chat_configured=runtime_config.chat_configured(),
        protocol=chat.protocol,
        base_url=chat.base_url,
        model=chat.model,
        api_key_set=bool(chat.api_key),
        api_key_masked=_mask(chat.api_key),
        embedding_configured=runtime_config.embedding_configured(),
        embedding_base_url=emb.base_url,
        embedding_model=emb.model,
        embedding_api_key_set=bool(emb.api_key),
        embedding_api_key_masked=_mask(emb.api_key),
    )


@router.get("/config", response_model=AIConfigOut)
async def get_config(_user: User = Depends(get_current_user)):
    return _config_out()


@router.put("/config", response_model=AIConfigOut)
async def save_config(
    body: AIConfigIn,
    _user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    """保存配置（key 留空保持不变；其余字段留空回退 .env），立即生效。"""
    row = await db.get(AIConfig, 1)
    if row is None:
        row = AIConfig(id=1)
        db.add(row)
    row.protocol = body.protocol
    row.base_url = body.base_url.strip()
    row.model = body.model.strip()
    row.embedding_base_url = body.embedding_base_url.strip()
    row.embedding_model = body.embedding_model.strip()
    if body.api_key.strip():
        row.api_key = body.api_key.strip()
    if body.embedding_api_key.strip():
        row.embedding_api_key = body.embedding_api_key.strip()
    await db.commit()

    await runtime_config.load(db)  # 重建 agent/向量库缓存，新配置立即生效
    return _config_out()


@router.post("/test", response_model=AITestOut)
async def test_connection(_user: User = Depends(get_current_user)):
    """用当前配置发一条最小消息验证连通性。"""
    if not runtime_config.chat_configured():
        return AITestOut(ok=False, error="未配置：请先填写 API Key 和模型名并保存")
    try:
        model = agent_service.build_model(max_tokens=32)
        resp = await model.ainvoke("ping")
        return AITestOut(ok=True, reply=str(resp.content)[:100] or "（空回复）")
    except Exception as e:  # noqa: BLE001 —— 测试接口要把失败原因带回给前端
        return AITestOut(ok=False, error=str(e)[:500])
