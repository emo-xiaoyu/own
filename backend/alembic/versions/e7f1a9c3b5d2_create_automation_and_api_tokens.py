"""create automation_config and api_tokens tables

Revision ID: e7f1a9c3b5d2
Revises: c3d9f1a4b2e8
Create Date: 2026-12-23 01:18:00.000000

"""
from typing import Sequence, Union

import sqlalchemy as sa
from alembic import op

revision: str = "e7f1a9c3b5d2"
down_revision: Union[str, None] = "c3d9f1a4b2e8"
branch_labels: Union[str, Sequence[str], None] = None
depends_on: Union[str, Sequence[str], None] = None


def upgrade() -> None:
    op.create_table(
        "automation_config",
        sa.Column("id", sa.Integer(), primary_key=True),
        sa.Column("daily_digest_enabled", sa.Boolean(), nullable=False, server_default=sa.false()),
        sa.Column("daily_digest_hour", sa.Integer(), nullable=False, server_default="22"),
        sa.Column("weekly_digest_enabled", sa.Boolean(), nullable=False, server_default=sa.false()),
        sa.Column("weekly_digest_weekday", sa.Integer(), nullable=False, server_default="6"),
        sa.Column("weekly_digest_hour", sa.Integer(), nullable=False, server_default="21"),
        sa.Column("todo_reminder_enabled", sa.Boolean(), nullable=False, server_default=sa.false()),
        sa.Column("todo_reminder_hour", sa.Integer(), nullable=False, server_default="9"),
        sa.Column("notify_on_coding_done", sa.Boolean(), nullable=False, server_default=sa.true()),
        sa.Column("notify_channel", sa.String(length=30), nullable=False, server_default="none"),
        sa.Column("webhook_url", sa.String(length=1000), nullable=False, server_default=""),
        sa.Column("telegram_bot_token", sa.String(length=300), nullable=False, server_default=""),
        sa.Column("telegram_chat_id", sa.String(length=120), nullable=False, server_default=""),
        sa.Column("last_daily_digest_date", sa.String(length=20), nullable=False, server_default=""),
        sa.Column("last_weekly_digest_key", sa.String(length=20), nullable=False, server_default=""),
        sa.Column("last_todo_reminder_date", sa.String(length=20), nullable=False, server_default=""),
        sa.Column(
            "updated_at",
            sa.DateTime(timezone=True),
            server_default=sa.func.now(),
            onupdate=sa.func.now(),
            nullable=False,
        ),
    )

    op.create_table(
        "api_tokens",
        sa.Column("id", sa.Integer(), primary_key=True),
        sa.Column("user_id", sa.Integer(), sa.ForeignKey("users.id", ondelete="CASCADE"), nullable=False),
        sa.Column("name", sa.String(length=120), nullable=False),
        sa.Column("token_prefix", sa.String(length=32), nullable=False),
        sa.Column("token_hash", sa.String(length=64), nullable=False),
        sa.Column("scopes", sa.String(length=200), nullable=False, server_default="capture,read"),
        sa.Column("revoked", sa.Boolean(), nullable=False, server_default=sa.false()),
        sa.Column("last_used_at", sa.DateTime(timezone=True), nullable=True),
        sa.Column("created_at", sa.DateTime(timezone=True), server_default=sa.func.now(), nullable=False),
    )
    op.create_index("ix_api_tokens_user_id", "api_tokens", ["user_id"])
    op.create_index("ix_api_tokens_token_hash", "api_tokens", ["token_hash"], unique=True)


def downgrade() -> None:
    op.drop_index("ix_api_tokens_token_hash", table_name="api_tokens")
    op.drop_index("ix_api_tokens_user_id", table_name="api_tokens")
    op.drop_table("api_tokens")
    op.drop_table("automation_config")
