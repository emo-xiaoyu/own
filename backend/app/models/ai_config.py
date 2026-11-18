from datetime import datetime

from sqlalchemy import DateTime, String, func
from sqlalchemy.orm import Mapped, mapped_column

from app.db.base import Base


class AIConfig(Base):
    """AI 运行时配置（单行表，id=1）。设置页保存，优先于 .env。"""

    __tablename__ = "ai_config"

    id: Mapped[int] = mapped_column(primary_key=True, default=1)
    # 聊天模型：openai(Chat Completions) | openai_responses | anthropic
    protocol: Mapped[str] = mapped_column(String(30), default="openai")
    base_url: Mapped[str] = mapped_column(String(500), default="")
    api_key: Mapped[str] = mapped_column(String(500), default="")
    model: Mapped[str] = mapped_column(String(100), default="")
    # 知识库向量 embedding（可与聊天不同服务商）
    embedding_base_url: Mapped[str] = mapped_column(String(500), default="")
    embedding_api_key: Mapped[str] = mapped_column(String(500), default="")
    embedding_model: Mapped[str] = mapped_column(String(100), default="")
    updated_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True), server_default=func.now(), onupdate=func.now()
    )
