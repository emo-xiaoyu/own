"""P1 云端自动化配置与个人访问令牌（Personal Access Token）模型。"""

from datetime import datetime

from sqlalchemy import Boolean, DateTime, ForeignKey, Integer, String, func
from sqlalchemy.orm import Mapped, mapped_column

from app.db.base import Base


class AutomationConfig(Base):
    """单行配置（id=1）：云端定时复盘、待办晨报提醒、编码完成推送及通知通道。"""

    __tablename__ = "automation_config"

    id: Mapped[int] = mapped_column(Integer, primary_key=True, default=1)

    # 定时复盘 & 提醒（北京时间 UTC+8）
    daily_digest_enabled: Mapped[bool] = mapped_column(Boolean, default=False)
    daily_digest_hour: Mapped[int] = mapped_column(Integer, default=22)

    weekly_digest_enabled: Mapped[bool] = mapped_column(Boolean, default=False)
    weekly_digest_weekday: Mapped[int] = mapped_column(Integer, default=6)  # 0=周一 .. 6=周日
    weekly_digest_hour: Mapped[int] = mapped_column(Integer, default=21)

    todo_reminder_enabled: Mapped[bool] = mapped_column(Boolean, default=False)
    todo_reminder_hour: Mapped[int] = mapped_column(Integer, default=9)

    notify_on_coding_done: Mapped[bool] = mapped_column(Boolean, default=True)

    # 通知通道：none | feishu | wecom | telegram | webhook
    notify_channel: Mapped[str] = mapped_column(String(30), default="none")
    webhook_url: Mapped[str] = mapped_column(String(1000), default="")
    telegram_bot_token: Mapped[str] = mapped_column(String(300), default="")
    telegram_chat_id: Mapped[str] = mapped_column(String(120), default="")

    # 幂等去重标记（避免容器重启重复触发）
    last_daily_digest_date: Mapped[str] = mapped_column(String(20), default="")
    last_weekly_digest_key: Mapped[str] = mapped_column(String(20), default="")
    last_todo_reminder_date: Mapped[str] = mapped_column(String(20), default="")

    updated_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True), server_default=func.now(), onupdate=func.now()
    )


class ApiToken(Base):
    """个人长期 API Token（仅保存 SHA-256 摘要，明文仅创建时展示一次）。"""

    __tablename__ = "api_tokens"

    id: Mapped[int] = mapped_column(primary_key=True)
    user_id: Mapped[int] = mapped_column(
        ForeignKey("users.id", ondelete="CASCADE"), index=True
    )
    name: Mapped[str] = mapped_column(String(120))
    token_prefix: Mapped[str] = mapped_column(String(32))
    token_hash: Mapped[str] = mapped_column(String(64), unique=True, index=True)
    scopes: Mapped[str] = mapped_column(String(200), default="capture,read")
    revoked: Mapped[bool] = mapped_column(Boolean, default=False)
    last_used_at: Mapped[datetime | None] = mapped_column(DateTime(timezone=True), default=None)
    created_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True), server_default=func.now()
    )
