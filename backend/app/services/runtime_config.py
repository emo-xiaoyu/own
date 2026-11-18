"""运行时 AI 配置：数据库（设置页保存）优先，.env 兜底。

单进程应用（uvicorn 单 worker），配置缓存在模块级；
启动（lifespan）和设置页保存后会调用 load() 重建缓存，
并重置 agent / 向量库单例让新配置立即生效。
"""

import logging
from dataclasses import dataclass

from sqlalchemy.ext.asyncio import AsyncSession

from app.core.config import settings

logger = logging.getLogger("uvicorn.error")

PROTOCOLS = ("openai", "openai_responses", "anthropic")


@dataclass(frozen=True)
class ChatConfig:
    protocol: str  # openai | openai_responses | anthropic
    base_url: str
    api_key: str
    model: str


@dataclass(frozen=True)
class EmbeddingConfig:
    base_url: str
    api_key: str
    model: str


def _first(*values: str) -> str:
    return next((v for v in values if v), "")


_chat: ChatConfig
_embedding: EmbeddingConfig


def _reset_to_env() -> None:
    global _chat, _embedding
    _chat = ChatConfig(
        protocol="openai",
        base_url=settings.openai_base_url,
        api_key=settings.openai_api_key,
        model=settings.openai_model,
    )
    _embedding = EmbeddingConfig(
        base_url=settings.embedding_base_url,
        api_key=settings.embedding_api_key,
        model=settings.embedding_model,
    )


_reset_to_env()  # 导入时先用 .env 兜底，load() 后再被数据库配置覆盖


async def load(db: AsyncSession) -> None:
    """读取数据库配置并合并 env（逐字段：库值非空优先），刷新各服务缓存。"""
    global _chat, _embedding
    from app.models.ai_config import AIConfig

    row = await db.get(AIConfig, 1)
    protocol = row.protocol if row and row.protocol in PROTOCOLS else "openai"
    _chat = ChatConfig(
        protocol=protocol,
        base_url=_first(row.base_url if row else "", settings.openai_base_url),
        api_key=_first(row.api_key if row else "", settings.openai_api_key),
        model=_first(row.model if row else "", settings.openai_model),
    )
    _embedding = EmbeddingConfig(
        base_url=_first(row.embedding_base_url if row else "", settings.embedding_base_url),
        api_key=_first(row.embedding_api_key if row else "", settings.embedding_api_key),
        model=_first(row.embedding_model if row else "", settings.embedding_model),
    )
    # 延迟导入避免环：让智能体与向量库按新配置重建
    from app.services import agent_service, knowledge_service

    agent_service.reset_agent()
    knowledge_service.reset_store()
    logger.info("[ai-config] 运行时配置已加载（protocol=%s, model=%s）", _chat.protocol, _chat.model)


def reset_to_env() -> None:
    """恢复为 .env 兜底配置并重置各服务缓存（测试间隔离用）。"""
    _reset_to_env()
    from app.services import agent_service, knowledge_service

    agent_service.reset_agent()
    knowledge_service.reset_store()


def chat() -> ChatConfig:
    return _chat


def chat_configured() -> bool:
    return bool(_chat.api_key and _chat.model)


def embedding() -> EmbeddingConfig:
    return _embedding


def embedding_configured() -> bool:
    return bool(_embedding.api_key and _embedding.model)
