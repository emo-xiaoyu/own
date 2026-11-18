"""create daily_quotes

Revision ID: a3f8c1d92e47
Revises: d82b4f6a9c13
Create Date: 2026-11-11 18:00:00.000000

"""
from typing import Sequence, Union

import sqlalchemy as sa
from alembic import op


# revision identifiers, used by Alembic.
revision: str = 'a3f8c1d92e47'
down_revision: Union[str, None] = 'd82b4f6a9c13'
branch_labels: Union[str, Sequence[str], None] = None
depends_on: Union[str, Sequence[str], None] = None


def upgrade() -> None:
    op.create_table(
        'daily_quotes',
        sa.Column('id', sa.Integer(), primary_key=True),
        sa.Column('date', sa.Date(), nullable=False),
        sa.Column('seq', sa.Integer(), nullable=False),
        sa.Column('content', sa.Text(), nullable=False),
        sa.Column('source', sa.String(length=200), nullable=False, server_default=''),
        sa.Column('from_ai', sa.Boolean(), nullable=False, server_default=sa.false()),
        sa.Column('is_current', sa.Boolean(), nullable=False, server_default=sa.false()),
        sa.Column('created_at', sa.DateTime(timezone=True), server_default=sa.func.now(), nullable=False),
        sa.UniqueConstraint('date', 'seq', name='uq_daily_quote_seq'),
    )
    op.create_index('ix_daily_quotes_date', 'daily_quotes', ['date'])


def downgrade() -> None:
    op.drop_index('ix_daily_quotes_date', table_name='daily_quotes')
    op.drop_table('daily_quotes')
