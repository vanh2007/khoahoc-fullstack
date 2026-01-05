"""add is_read to chat_messages

Revision ID: 3ca4aa395162
Revises: add_is_active_courses
Create Date: 2026-01-04 10:03:57.593834

"""
from alembic import op
import sqlalchemy as sa


# revision identifiers, used by Alembic.
revision = '3ca4aa395162'
down_revision = 'add_is_active_courses'
branch_labels = None
depends_on = None


def upgrade():
    # Add is_read column with default value TRUE for existing messages
    op.add_column('chat_messages', sa.Column('is_read', sa.Boolean(), server_default=sa.text('true'), nullable=False))


def downgrade():
    op.drop_column('chat_messages', 'is_read')

