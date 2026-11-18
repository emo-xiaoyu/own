"""agent memory and session rolling summary

Revision ID: d82b4f6a9c13
Revises: c7e2a4f8d1b6
Create Date: 2026-11-12

- 新增 agent_memories 表：园丁长期记忆（跨会话）
- chat_sessions 加 summary / summary_until_id：滑出上下文窗口的旧消息滚动摘要
"""

from alembic import op
import sqlalchemy as sa

# revision identifiers, used by Alembic.
revision = "d82b4f6a9c13"
down_revision = "c7e2a4f8d1b6"
branch_labels = None
depends_on = None


def upgrade() -> None:
    op.create_table(
        "agent_memories",
        sa.Column("id", sa.Integer(), primary_key=True),
        sa.Column("content", sa.Text(), nullable=False),
        sa.Column("kind", sa.String(20), nullable=False, server_default="fact"),
        sa.Column("source", sa.String(50), nullable=False, server_default="agent"),
        sa.Column(
            "created_at", sa.DateTime(timezone=True), server_default=sa.func.now(), nullable=False
        ),
        sa.Column(
            "updated_at", sa.DateTime(timezone=True), server_default=sa.func.now(), nullable=False
        ),
    )
    op.add_column("chat_sessions", sa.Column("summary", sa.Text(), nullable=True))
    op.add_column(
        "chat_sessions",
        sa.Column("summary_until_id", sa.Integer(), nullable=False, server_default="0"),
    )


def downgrade() -> None:
    op.drop_column("chat_sessions", "summary_until_id")
    op.drop_column("chat_sessions", "summary")
    op.drop_table("agent_memories")
