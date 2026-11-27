"""create garden_plants

Revision ID: e5f8a2b9c4d1
Revises: b7c4e1a9d3f2
Create Date: 2026-11-24 00:00:00.000000

"""
from typing import Sequence, Union

import sqlalchemy as sa
from alembic import op


# revision identifiers, used by Alembic.
revision: str = 'e5f8a2b9c4d1'
down_revision: Union[str, None] = 'b7c4e1a9d3f2'
branch_labels: Union[str, Sequence[str], None] = None
depends_on: Union[str, Sequence[str], None] = None


def upgrade() -> None:
    op.create_table(
        'garden_plants',
        sa.Column('id', sa.Integer(), primary_key=True),
        sa.Column('message', sa.Text(), nullable=False),
        sa.Column('author', sa.String(length=24), nullable=False, server_default=''),
        sa.Column('species', sa.String(length=20), nullable=False),
        sa.Column('client_key', sa.String(length=64), nullable=False, server_default=''),
        sa.Column('planted_at', sa.DateTime(timezone=True), server_default=sa.func.now(), nullable=False),
        sa.Column('harvested_at', sa.DateTime(timezone=True), nullable=True),
    )
    op.create_index('ix_garden_plants_species', 'garden_plants', ['species'])
    op.create_index('ix_garden_plants_client_key', 'garden_plants', ['client_key'])
    op.create_index('ix_garden_plants_planted_at', 'garden_plants', ['planted_at'])
    op.create_index('ix_garden_plants_harvested_at', 'garden_plants', ['harvested_at'])


def downgrade() -> None:
    op.drop_index('ix_garden_plants_harvested_at', table_name='garden_plants')
    op.drop_index('ix_garden_plants_planted_at', table_name='garden_plants')
    op.drop_index('ix_garden_plants_client_key', table_name='garden_plants')
    op.drop_index('ix_garden_plants_species', table_name='garden_plants')
    op.drop_table('garden_plants')
