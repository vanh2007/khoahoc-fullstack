"""Add is_active column to courses

Revision ID: add_is_active_courses
Revises: fb9259b91bce
Create Date: 2026-01-02 12:00:00.000000

"""
from alembic import op
import sqlalchemy as sa


# revision identifiers, used by Alembic.
revision = 'add_is_active_courses'
down_revision = '265a0dbc2c80'
branch_labels = None
depends_on = None


def upgrade():
    # Add is_active column with default True
    with op.batch_alter_table('courses', schema=None) as batch_op:
        batch_op.add_column(sa.Column('is_active', sa.Boolean(), nullable=False, server_default='1'))


def downgrade():
    # Remove is_active column
    with op.batch_alter_table('courses', schema=None) as batch_op:
        batch_op.drop_column('is_active')

