"""create blindbox_draws

Revision ID: b7c4e1a9d3f2
Revises: a3f8c1d92e47
Create Date: 2026-11-12 15:40:00.000000

"""
from typing import Sequence, Union

import sqlalchemy as sa
from alembic import op


# revision identifiers, used by Alembic.
revision: str = 'b7c4e1a9d3f2'
down_revision: Union[str, None] = 'a3f8c1d92e47'
branch_labels: Union[str, Sequence[str], None] = None
depends_on: Union[str, Sequence[str], None] = None


def upgrade() -> None:
    op.create_table(
        'blindbox_draws',
        sa.Column('id', sa.Integer(), primary_key=True),
        sa.Column('batch', sa.String(length=40), nullable=False),
        sa.Column('sprite_id', sa.String(length=40), nullable=False),
        sa.Column('rarity', sa.String(length=10), nullable=False),
        sa.Column('client_key', sa.String(length=64), nullable=False, server_default=''),
        sa.Column('draw_day', sa.Date(), nullable=False),
        sa.Column('created_at', sa.DateTime(timezone=True), server_default=sa.func.now(), nullable=False),
    )
    op.create_index('ix_blindbox_draws_batch', 'blindbox_draws', ['batch'])
    op.create_index('ix_blindbox_draws_sprite_id', 'blindbox_draws', ['sprite_id'])
    op.create_index('ix_blindbox_draws_rarity', 'blindbox_draws', ['rarity'])
    op.create_index('ix_blindbox_draws_client_key', 'blindbox_draws', ['client_key'])
    op.create_index('ix_blindbox_draws_draw_day', 'blindbox_draws', ['draw_day'])


def downgrade() -> None:
    op.drop_index('ix_blindbox_draws_draw_day', table_name='blindbox_draws')
    op.drop_index('ix_blindbox_draws_client_key', table_name='blindbox_draws')
    op.drop_index('ix_blindbox_draws_rarity', table_name='blindbox_draws')
    op.drop_index('ix_blindbox_draws_sprite_id', table_name='blindbox_draws')
    op.drop_index('ix_blindbox_draws_batch', table_name='blindbox_draws')
    op.drop_table('blindbox_draws')
