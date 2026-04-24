"""add visual intelligence to scans

Revision ID: 006
Revises: 005
Create Date: 2026-04-18 21:30:00
"""
from alembic import op
import sqlalchemy as sa
from sqlalchemy.dialects import postgresql

revision = "006"
down_revision = "005"
branch_labels = None
depends_on = None


def upgrade():
    conn = op.get_bind()
    res = conn.execute(sa.text("SELECT column_name FROM information_schema.columns WHERE table_name='scans' AND column_name='visual_intelligence'"))
    if not res.fetchone():
        op.add_column("scans", sa.Column("visual_intelligence", postgresql.JSONB(), nullable=True))


def downgrade():
    op.drop_column("scans", "visual_intelligence")
