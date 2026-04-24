"""add scan mode and selected attacks

Revision ID: 007
Revises: 006
Create Date: 2026-04-21 20:30:00
"""
from alembic import op
import sqlalchemy as sa
from sqlalchemy.dialects import postgresql

revision = "007"
down_revision = "006"
branch_labels = None
depends_on = None


def upgrade():
    conn = op.get_bind()

    scan_mode_exists = conn.execute(
        sa.text(
            "SELECT column_name FROM information_schema.columns "
            "WHERE table_name='scans' AND column_name='scan_mode'"
        )
    ).fetchone()
    if not scan_mode_exists:
        op.add_column(
            "scans",
            sa.Column("scan_mode", sa.String(length=20), nullable=True),
        )
        conn.execute(sa.text("UPDATE scans SET scan_mode='complete' WHERE scan_mode IS NULL"))
        op.alter_column("scans", "scan_mode", nullable=False, server_default="complete")

    selected_attacks_exists = conn.execute(
        sa.text(
            "SELECT column_name FROM information_schema.columns "
            "WHERE table_name='scans' AND column_name='selected_attacks'"
        )
    ).fetchone()
    if not selected_attacks_exists:
        op.add_column(
            "scans",
            sa.Column("selected_attacks", postgresql.JSONB(astext_type=sa.Text()), nullable=True),
        )


def downgrade():
    op.drop_column("scans", "selected_attacks")
    op.drop_column("scans", "scan_mode")
