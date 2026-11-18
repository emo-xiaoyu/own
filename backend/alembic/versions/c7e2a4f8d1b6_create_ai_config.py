"""create ai_config

Revision ID: c7e2a4f8d1b6
Revises: b3a1d9c2e7f4
Create Date: 2026-11-09 20:00:00.000000

"""
from typing import Sequence, Union

import sqlalchemy as sa
from alembic import op


# revision identifiers, used by Alembic.
revision: str = 'c7e2a4f8d1b6'
down_revision: Union[str, None] = 'b3a1d9c2e7f4'
branch_labels: Union[str, Sequence[str], None] = None
depends_on: Union[str, Sequence[str], None] = None


def upgrade() -> None:
    op.create_table(
        'ai_config',
        sa.Column('id', sa.Integer(), primary_key=True),
        sa.Column('protocol', sa.String(length=30), nullable=False, server_default='openai'),
        sa.Column('base_url', sa.String(length=500), nullable=False, server_default=''),
        sa.Column('api_key', sa.String(length=500), nullable=False, server_default=''),
        sa.Column('model', sa.String(length=100), nullable=False, server_default=''),
        sa.Column('embedding_base_url', sa.String(length=500), nullable=False, server_default=''),
        sa.Column('embedding_api_key', sa.String(length=500), nullable=False, server_default=''),
        sa.Column('embedding_model', sa.String(length=100), nullable=False, server_default=''),
        sa.Column('updated_at', sa.DateTime(timezone=True), server_default=sa.func.now(), nullable=False),
    )


def downgrade() -> None:
    op.drop_table('ai_config')
