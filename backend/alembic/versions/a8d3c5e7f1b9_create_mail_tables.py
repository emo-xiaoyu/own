"""create mail_accounts and mail_messages tables

Revision ID: a8d3c5e7f1b9
Revises: f2c8d4a1e9b7
Create Date: 2026-12-26 03:28:00.000000

"""
from typing import Sequence, Union

import sqlalchemy as sa
from alembic import op

revision: str = "a8d3c5e7f1b9"
down_revision: Union[str, None] = "f2c8d4a1e9b7"
branch_labels: Union[str, Sequence[str], None] = None
depends_on: Union[str, Sequence[str], None] = None


def upgrade() -> None:
    op.create_table(
        "mail_accounts",
        sa.Column("id", sa.Integer(), primary_key=True),
        sa.Column("email_address", sa.String(length=240), nullable=False),
        sa.Column("display_name", sa.String(length=120), nullable=False, server_default=""),
        sa.Column("provider", sa.String(length=40), nullable=False, server_default="custom"),
        sa.Column("auth_type", sa.String(length=30), nullable=False, server_default="password"),
        sa.Column("color", sa.String(length=24), nullable=False, server_default="#2563eb"),
        sa.Column("imap_host", sa.String(length=200), nullable=False, server_default=""),
        sa.Column("imap_port", sa.Integer(), nullable=False, server_default="993"),
        sa.Column("imap_ssl", sa.Boolean(), nullable=False, server_default=sa.true()),
        sa.Column("smtp_host", sa.String(length=200), nullable=False, server_default=""),
        sa.Column("smtp_port", sa.Integer(), nullable=False, server_default="465"),
        sa.Column("smtp_ssl", sa.Boolean(), nullable=False, server_default=sa.true()),
        sa.Column("username", sa.String(length=240), nullable=False, server_default=""),
        sa.Column("encrypted_password", sa.Text(), nullable=False, server_default=""),
        sa.Column("oauth_client_id", sa.String(length=300), nullable=False, server_default=""),
        sa.Column("encrypted_client_secret", sa.Text(), nullable=False, server_default=""),
        sa.Column("oauth_tenant_id", sa.String(length=120), nullable=False, server_default="common"),
        sa.Column("encrypted_access_token", sa.Text(), nullable=False, server_default=""),
        sa.Column("encrypted_refresh_token", sa.Text(), nullable=False, server_default=""),
        sa.Column("token_expires_at", sa.DateTime(timezone=True), nullable=True),
        sa.Column("proxy_url", sa.String(length=300), nullable=False, server_default=""),
        sa.Column("enabled", sa.Boolean(), nullable=False, server_default=sa.true()),
        sa.Column("last_synced_at", sa.DateTime(timezone=True), nullable=True),
        sa.Column("last_error", sa.String(length=500), nullable=False, server_default=""),
        sa.Column("created_at", sa.DateTime(timezone=True), server_default=sa.func.now(), nullable=False),
        sa.Column(
            "updated_at",
            sa.DateTime(timezone=True),
            server_default=sa.func.now(),
            onupdate=sa.func.now(),
            nullable=False,
        ),
    )
    op.create_index("ix_mail_accounts_email_address", "mail_accounts", ["email_address"])

    op.create_table(
        "mail_messages",
        sa.Column("id", sa.Integer(), primary_key=True),
        sa.Column("account_id", sa.Integer(), sa.ForeignKey("mail_accounts.id", ondelete="CASCADE"), nullable=False),
        sa.Column("remote_uid", sa.String(length=240), nullable=False),
        sa.Column("message_id_header", sa.String(length=300), nullable=False, server_default=""),
        sa.Column("folder", sa.String(length=60), nullable=False, server_default="INBOX"),
        sa.Column("subject", sa.String(length=500), nullable=False, server_default=""),
        sa.Column("sender_name", sa.String(length=200), nullable=False, server_default=""),
        sa.Column("sender_email", sa.String(length=240), nullable=False, server_default=""),
        sa.Column("recipients", sa.Text(), nullable=False, server_default=""),
        sa.Column("snippet", sa.String(length=500), nullable=False, server_default=""),
        sa.Column("body_text", sa.Text(), nullable=False, server_default=""),
        sa.Column("body_html", sa.Text(), nullable=False, server_default=""),
        sa.Column("is_read", sa.Boolean(), nullable=False, server_default=sa.false()),
        sa.Column("is_starred", sa.Boolean(), nullable=False, server_default=sa.false()),
        sa.Column("has_attachments", sa.Boolean(), nullable=False, server_default=sa.false()),
        sa.Column("attachments_json", sa.Text(), nullable=False, server_default="[]"),
        sa.Column("ai_summary", sa.Text(), nullable=False, server_default=""),
        sa.Column("linked_todo_id", sa.Integer(), nullable=True),
        sa.Column("linked_note_id", sa.Integer(), nullable=True),
        sa.Column("received_at", sa.DateTime(timezone=True), server_default=sa.func.now(), nullable=False),
        sa.Column("created_at", sa.DateTime(timezone=True), server_default=sa.func.now(), nullable=False),
        sa.UniqueConstraint("account_id", "folder", "remote_uid", name="uq_mail_account_folder_uid"),
    )
    op.create_index("ix_mail_messages_account_id", "mail_messages", ["account_id"])
    op.create_index("ix_mail_messages_folder", "mail_messages", ["folder"])
    op.create_index("ix_mail_messages_sender_email", "mail_messages", ["sender_email"])
    op.create_index("ix_mail_messages_is_read", "mail_messages", ["is_read"])
    op.create_index("ix_mail_messages_is_starred", "mail_messages", ["is_starred"])
    op.create_index("ix_mail_messages_received_at", "mail_messages", ["received_at"])


def downgrade() -> None:
    op.drop_index("ix_mail_messages_received_at", table_name="mail_messages")
    op.drop_index("ix_mail_messages_is_starred", table_name="mail_messages")
    op.drop_index("ix_mail_messages_is_read", table_name="mail_messages")
    op.drop_index("ix_mail_messages_sender_email", table_name="mail_messages")
    op.drop_index("ix_mail_messages_folder", table_name="mail_messages")
    op.drop_index("ix_mail_messages_account_id", table_name="mail_messages")
    op.drop_table("mail_messages")
    op.drop_index("ix_mail_accounts_email_address", table_name="mail_accounts")
    op.drop_table("mail_accounts")
