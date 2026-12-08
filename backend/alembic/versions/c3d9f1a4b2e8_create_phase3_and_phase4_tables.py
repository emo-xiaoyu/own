"""create phase3 media_jobs and phase4 coding_tasks tables

Revision ID: c3d9f1a4b2e8
Revises: 9a4c2d8e1f30
Create Date: 2026-12-08 10:42:00.000000

"""
from typing import Sequence, Union

import sqlalchemy as sa
from alembic import op

revision: str = "c3d9f1a4b2e8"
down_revision: Union[str, None] = "9a4c2d8e1f30"
branch_labels: Union[str, Sequence[str], None] = None
depends_on: Union[str, Sequence[str], None] = None


def upgrade() -> None:
    op.create_table(
        "media_jobs",
        sa.Column("id", sa.Integer(), primary_key=True),
        sa.Column("kind", sa.String(length=40), nullable=False, server_default="image"),
        sa.Column("title", sa.String(length=240), nullable=False, server_default=""),
        sa.Column("prompt", sa.Text(), nullable=False, server_default=""),
        sa.Column("params_json", sa.Text(), nullable=False, server_default="{}"),
        sa.Column("status", sa.String(length=30), nullable=False, server_default="done"),
        sa.Column("output_url", sa.String(length=500), nullable=False, server_default=""),
        sa.Column("log_text", sa.Text(), nullable=False, server_default=""),
        sa.Column("created_at", sa.DateTime(timezone=True), server_default=sa.func.now(), nullable=False),
    )

    op.create_table(
        "coding_tasks",
        sa.Column("id", sa.Integer(), primary_key=True),
        sa.Column("project_id", sa.Integer(), sa.ForeignKey("projects.id", ondelete="SET NULL"), nullable=True),
        sa.Column("workspace_path", sa.String(length=500), nullable=False, server_default=""),
        sa.Column("title", sa.String(length=240), nullable=False),
        sa.Column("instruction", sa.Text(), nullable=False, server_default=""),
        sa.Column("status", sa.String(length=30), nullable=False, server_default="queued"),
        sa.Column("plan_md", sa.Text(), nullable=False, server_default=""),
        sa.Column("proposed_files_json", sa.Text(), nullable=False, server_default="[]"),
        sa.Column("command_log", sa.Text(), nullable=False, server_default=""),
        sa.Column("created_at", sa.DateTime(timezone=True), server_default=sa.func.now(), nullable=False),
        sa.Column("updated_at", sa.DateTime(timezone=True), server_default=sa.func.now(), onupdate=sa.func.now(), nullable=False),
    )
    op.create_index("ix_coding_tasks_project_id", "coding_tasks", ["project_id"])


def downgrade() -> None:
    op.drop_index("ix_coding_tasks_project_id", table_name="coding_tasks")
    op.drop_table("coding_tasks")
    op.drop_table("media_jobs")
