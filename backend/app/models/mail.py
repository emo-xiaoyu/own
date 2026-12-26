"""统一邮箱管理模型：多服务商邮箱账号（IMAP/SMTP + Google/Microsoft OAuth2）与本地聚合邮件缓存。"""

from datetime import datetime

from sqlalchemy import Boolean, DateTime, ForeignKey, Integer, String, Text, UniqueConstraint, func
from sqlalchemy.orm import Mapped, mapped_column

from app.db.base import Base


class MailAccount(Base):
    """接入的外部邮箱账号（密码与 OAuth 凭证均使用 Fernet 对称加密存储）。"""

    __tablename__ = "mail_accounts"

    id: Mapped[int] = mapped_column(primary_key=True)
    email_address: Mapped[str] = mapped_column(String(240), index=True)
    display_name: Mapped[str] = mapped_column(String(120), default="")
    # gmail | qq | netease_163 | netease_126 | netease_yeah | outlook | icloud | custom
    provider: Mapped[str] = mapped_column(String(40), default="custom")
    # password (IMAP/SMTP 授权码或应用专用密码) | oauth_google | oauth_microsoft
    auth_type: Mapped[str] = mapped_column(String(30), default="password")
    color: Mapped[str] = mapped_column(String(24), default="#2563eb")

    # IMAP / SMTP 配置
    imap_host: Mapped[str] = mapped_column(String(200), default="")
    imap_port: Mapped[int] = mapped_column(Integer, default=993)
    imap_ssl: Mapped[bool] = mapped_column(Boolean, default=True)
    smtp_host: Mapped[str] = mapped_column(String(200), default="")
    smtp_port: Mapped[int] = mapped_column(Integer, default=465)
    smtp_ssl: Mapped[bool] = mapped_column(Boolean, default=True)
    username: Mapped[str] = mapped_column(String(240), default="")
    encrypted_password: Mapped[str] = mapped_column(Text, default="")

    # Google / Microsoft OAuth 2.0 配置与令牌（加密落库）
    oauth_client_id: Mapped[str] = mapped_column(String(300), default="")
    encrypted_client_secret: Mapped[str] = mapped_column(Text, default="")
    oauth_tenant_id: Mapped[str] = mapped_column(String(120), default="common")
    encrypted_access_token: Mapped[str] = mapped_column(Text, default="")
    encrypted_refresh_token: Mapped[str] = mapped_column(Text, default="")
    token_expires_at: Mapped[datetime | None] = mapped_column(DateTime(timezone=True), default=None)

    # 可选出站代理（如国内云服务器连接 Gmail 使用 http://127.0.0.1:7890）
    proxy_url: Mapped[str] = mapped_column(String(300), default="")
    enabled: Mapped[bool] = mapped_column(Boolean, default=True)
    last_synced_at: Mapped[datetime | None] = mapped_column(DateTime(timezone=True), default=None)
    last_error: Mapped[str] = mapped_column(String(500), default="")

    created_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True), server_default=func.now()
    )
    updated_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True), server_default=func.now(), onupdate=func.now()
    )


class MailMessage(Base):
    """聚合收件箱/已发送邮件缓存，支持跨账号全文搜索、AI 摘要与一键转待办/RAG 笔记。"""

    __tablename__ = "mail_messages"
    __table_args__ = (
        UniqueConstraint("account_id", "folder", "remote_uid", name="uq_mail_account_folder_uid"),
    )

    id: Mapped[int] = mapped_column(primary_key=True)
    account_id: Mapped[int] = mapped_column(
        ForeignKey("mail_accounts.id", ondelete="CASCADE"), index=True
    )
    remote_uid: Mapped[str] = mapped_column(String(240))
    message_id_header: Mapped[str] = mapped_column(String(300), default="")
    folder: Mapped[str] = mapped_column(String(60), default="INBOX", index=True)

    subject: Mapped[str] = mapped_column(String(500), default="")
    sender_name: Mapped[str] = mapped_column(String(200), default="")
    sender_email: Mapped[str] = mapped_column(String(240), default="", index=True)
    recipients: Mapped[str] = mapped_column(Text, default="")
    snippet: Mapped[str] = mapped_column(String(500), default="")
    body_text: Mapped[str] = mapped_column(Text, default="")
    body_html: Mapped[str] = mapped_column(Text, default="")

    is_read: Mapped[bool] = mapped_column(Boolean, default=False, index=True)
    is_starred: Mapped[bool] = mapped_column(Boolean, default=False, index=True)
    has_attachments: Mapped[bool] = mapped_column(Boolean, default=False)
    attachments_json: Mapped[str] = mapped_column(Text, default="[]")

    ai_summary: Mapped[str] = mapped_column(Text, default="")
    linked_todo_id: Mapped[int | None] = mapped_column(Integer, nullable=True, default=None)
    linked_note_id: Mapped[int | None] = mapped_column(Integer, nullable=True, default=None)

    received_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True), server_default=func.now(), index=True
    )
    created_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True), server_default=func.now()
    )
