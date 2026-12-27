"""add evidence and learning tables

Revision ID: 7f129caebe7b
Revises: ad805d8f0bca
Create Date: 2026-12-27 21:59:40.000094

"""
from typing import Sequence, Union

from alembic import op
import sqlalchemy as sa


# revision identifiers, used by Alembic.
revision: str = '7f129caebe7b'
down_revision: Union[str, Sequence[str], None] = 'ad805d8f0bca'
branch_labels: Union[str, Sequence[str], None] = None
depends_on: Union[str, Sequence[str], None] = None


def upgrade() -> None:
    """Upgrade schema."""
    op.create_table(
        "attempts",
        sa.Column("id", sa.Integer(), autoincrement=True, nullable=False),
        sa.Column("unit_id", sa.String(length=100), nullable=False),
        sa.Column("kind", sa.String(length=20), nullable=False),
        sa.Column("attempt_no", sa.Integer(), nullable=False),
        sa.Column("status", sa.String(length=20), server_default="in_progress", nullable=False),
        sa.Column("tasks_json", sa.JSON(), nullable=False),
        sa.Column("answers_json", sa.JSON(), nullable=False),
        sa.Column("result_json", sa.JSON(), nullable=True),
        sa.Column("created_at", sa.DateTime(timezone=True), nullable=False),
        sa.Column("graded_at", sa.DateTime(timezone=True), nullable=True),
        sa.ForeignKeyConstraint(["unit_id"], ["units.id"]),
        sa.PrimaryKeyConstraint("id"),
        sa.UniqueConstraint("unit_id", "kind", "attempt_no", name="uq_attempts_unit_kind_attempt_no"),
        sa.CheckConstraint(
            "kind IN ('diagnostic', 'prove', 'warmup', 'detour_micro')",
            name="ck_attempts_kind",
        ),
        sa.CheckConstraint(
            "status IN ('in_progress', 'graded', 'abandoned')",
            name="ck_attempts_status",
        ),
        sa.CheckConstraint("attempt_no > 0", name="ck_attempts_attempt_no"),
    )

    op.create_table(
        "unit_evidence",
        sa.Column("id", sa.Integer(), autoincrement=True, nullable=False),
        sa.Column("unit_id", sa.String(length=100), nullable=False),
        sa.Column("level", sa.Integer(), nullable=False),
        sa.Column("observed_at", sa.DateTime(timezone=True), nullable=False),
        sa.Column("source", sa.String(length=30), nullable=False),
        sa.Column("attempt_id", sa.Integer(), nullable=True),
        sa.Column("interview_id", sa.Integer(), nullable=True),
        sa.Column("rationale", sa.Text(), nullable=False),
        sa.Column("criteria_json", sa.JSON(), nullable=False),
        sa.ForeignKeyConstraint(["attempt_id"], ["attempts.id"]),
        sa.ForeignKeyConstraint(["unit_id"], ["units.id"]),
        sa.PrimaryKeyConstraint("id"),
        sa.CheckConstraint("level BETWEEN 1 AND 3", name="ck_unit_evidence_level"),
        sa.CheckConstraint(
            "source IN ('diagnostic', 'prove', 'project_interview')",
            name="ck_unit_evidence_source",
        ),
        sa.CheckConstraint(
            "length(trim(replace(replace(replace(rationale, char(9), ''), char(10), ''), char(13), ''))) > 0",
            name="ck_unit_evidence_rationale_nonempty",
        ),
    )
    op.create_index(
        "ix_unit_evidence_unit_observed",
        "unit_evidence",
        ["unit_id", "observed_at"],
        unique=False,
    )

    op.create_table(
        "session_drafts",
        sa.Column("unit_id", sa.String(length=100), nullable=False),
        sa.Column("state_json", sa.JSON(), nullable=False),
        sa.Column("updated_at", sa.DateTime(timezone=True), nullable=False),
        sa.ForeignKeyConstraint(["unit_id"], ["units.id"]),
        sa.PrimaryKeyConstraint("unit_id"),
    )

    op.create_table(
        "debts",
        sa.Column("id", sa.Integer(), autoincrement=True, nullable=False),
        sa.Column("unit_id", sa.String(length=100), nullable=True),
        sa.Column("title", sa.String(length=200), nullable=False),
        sa.Column("note", sa.Text(), nullable=True),
        sa.Column("origin", sa.String(length=50), nullable=False),
        sa.Column("status", sa.String(length=20), server_default="open", nullable=False),
        sa.Column("created_at", sa.DateTime(timezone=True), nullable=False),
        sa.Column("resolved_at", sa.DateTime(timezone=True), nullable=True),
        sa.ForeignKeyConstraint(["unit_id"], ["units.id"]),
        sa.PrimaryKeyConstraint("id"),
        sa.CheckConstraint(
            "status IN ('open', 'resolved', 'dismissed')", name="ck_debts_status"
        ),
        sa.CheckConstraint(
            "length(trim(replace(replace(replace(title, char(9), ''), char(10), ''), char(13), ''))) > 0", name="ck_debts_title_nonempty"
        ),
        sa.CheckConstraint(
            "length(trim(replace(replace(replace(origin, char(9), ''), char(10), ''), char(13), ''))) > 0", name="ck_debts_origin_nonempty"
        ),
    )
    op.create_index("ix_debts_unit_status", "debts", ["unit_id", "status"], unique=False)


def downgrade() -> None:
    """Downgrade schema."""
    op.drop_index("ix_debts_unit_status", table_name="debts")
    op.drop_table("debts")
    op.drop_table("session_drafts")
    op.drop_index("ix_unit_evidence_unit_observed", table_name="unit_evidence")
    op.drop_table("unit_evidence")
    op.drop_table("attempts")
