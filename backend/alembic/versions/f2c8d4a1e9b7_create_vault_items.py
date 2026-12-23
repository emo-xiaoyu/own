"""create vault_items table

Revision ID: f2c8d4a1e9b7
Revises: e7f1a9c3b5d2
Create Date: 2026-12-23 01:40:00.000000

"""
from typing import Sequence, Union

import sqlalchemy as sa
from alembic import op

revision: str = "f2c8d4a1e9b7"
down_revision: Union[str, None] = "e7f1a9c3b5d2"
branch_labels: Union[str, Sequence[str], None] = None
depends_on: Union[str, Sequence[str], None] = None


def upgrade() -> None:
    op.create_table(
        "vault_items",
        sa.Column("id", sa.Integer(), primary_key=True),
        sa.Column("kind", sa.String(length=20), nullable=False, server_default="clip"),
        sa.Column("title", sa.String(length=240), nullable=False, server_default=""),
        sa.Column("content_text", sa.Text(), nullable=False, server_default=""),
        sa.Column("file_name", sa.String(length=260), nullable=False, server_default=""),
        sa.Column("storage_name", sa.String(length=260), nullable=False, server_default=""),
        sa.Column("mime_type", sa.String(length=120), nullable=False, server_default=""),
        sa.Column("size_bytes", sa.Integer(), nullable=False, server_default="0"),
        sa.Column("pinned", sa.Boolean(), nullable=False, server_default=sa.false()),
        sa.Column("indexed_note_id", sa.Integer(), nullable=True),
        sa.Column("created_at", sa.DateTime(timezone=True), server_default=sa.func.now(), nullable=False),
        sa.Column(
            "updated_at",
            sa.DateTime(timezone=True),
            server_default=sa.func.now(),
            onupdate=sa.func.now(),
            nullable=False,
        ),
    )
    op.create_index("ix_vault_items_kind", "vault_items", ["kind"])


def downgrade() -> None:
    op.drop_index("ix_vault_items_kind", table_name="vault_items")
    op.drop_table("vault_items")
