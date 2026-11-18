"""enable pgvector extension

Revision ID: b3a1d9c2e7f4
Revises: f9640bfd7fb6
Create Date: 2026-11-09 12:00:00.000000

"""
from typing import Sequence, Union

from alembic import op


# revision identifiers, used by Alembic.
revision: str = 'b3a1d9c2e7f4'
down_revision: Union[str, None] = 'f9640bfd7fb6'
branch_labels: Union[str, Sequence[str], None] = None
depends_on: Union[str, Sequence[str], None] = None


def upgrade() -> None:
    # pgvector 扩展：知识库向量检索依赖（langchain-postgres 的 langchain_pg_* 表使用 vector 列）
    op.execute('CREATE EXTENSION IF NOT EXISTS vector')


def downgrade() -> None:
    # 不随降级卸载扩展，避免连带删除 langchain_pg_* 表里的向量数据
    pass
