"""SQLAlchemy models cho DevPath."""

from datetime import datetime, timezone

from sqlalchemy import (
    JSON,
    CheckConstraint,
    DateTime,
    ForeignKey,
    Index,
    Integer,
    String,
    Text,
    UniqueConstraint,
)
from sqlalchemy.orm import DeclarativeBase, Mapped, mapped_column


def utcnow() -> datetime:
    """UTC naive — SQLite không lưu timezone; thống nhất quy ước này cho mọi timestamp."""
    return datetime.now(timezone.utc).replace(tzinfo=None)


class Base(DeclarativeBase):
    pass


class Unit(Base):
    """Một unit trong catalog năng lực (định danh ổn định bằng slug)."""

    __tablename__ = "units"
    __table_args__ = (
        CheckConstraint("target_level BETWEEN 1 AND 3", name="ck_units_target_level"),
        CheckConstraint("origin IN ('seed', 'ai')", name="ck_units_origin"),
        CheckConstraint("status IN ('active', 'proposed', 'rejected')", name="ck_units_status"),
    )

    id: Mapped[str] = mapped_column(String(100), primary_key=True)
    module: Mapped[str] = mapped_column(String(100), nullable=False)
    order_hint: Mapped[int] = mapped_column(Integer, nullable=False)
    title: Mapped[str] = mapped_column(String(200), nullable=False)
    summary: Mapped[str] = mapped_column(Text, nullable=False)
    domain: Mapped[str] = mapped_column(String(50), nullable=False)
    target_level: Mapped[int] = mapped_column(Integer, nullable=False)
    prereq_ids: Mapped[list[str]] = mapped_column(JSON, nullable=False, default=list)
    origin: Mapped[str] = mapped_column(
        String(20), nullable=False, default="seed", server_default="seed"
    )
    status: Mapped[str] = mapped_column(
        String(20), nullable=False, default="active", server_default="active"
    )
    created_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True), nullable=False, default=utcnow
    )


class Attempt(Base):
    """Một lượt làm bài (chẩn đoán, prove, warm-up, detour micro)."""

    __tablename__ = "attempts"
    __table_args__ = (
        CheckConstraint(
            "kind IN ('diagnostic', 'prove', 'warmup', 'detour_micro')",
            name="ck_attempts_kind",
        ),
        CheckConstraint(
            "status IN ('in_progress', 'graded', 'abandoned')",
            name="ck_attempts_status",
        ),
        CheckConstraint("attempt_no > 0", name="ck_attempts_attempt_no"),
        UniqueConstraint("unit_id", "kind", "attempt_no", name="uq_attempts_unit_kind_attempt_no"),
    )

    id: Mapped[int] = mapped_column(Integer, primary_key=True, autoincrement=True)
    unit_id: Mapped[str] = mapped_column(
        String(100), ForeignKey("units.id"), nullable=False
    )
    kind: Mapped[str] = mapped_column(String(20), nullable=False)
    attempt_no: Mapped[int] = mapped_column(Integer, nullable=False)
    status: Mapped[str] = mapped_column(
        String(20), nullable=False, default="in_progress", server_default="in_progress"
    )
    tasks_json: Mapped[list] = mapped_column(JSON, nullable=False, default=list)
    answers_json: Mapped[dict] = mapped_column(JSON, nullable=False, default=dict)
    result_json: Mapped[dict | None] = mapped_column(JSON, nullable=True)
    created_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True), nullable=False, default=utcnow
    )
    graded_at: Mapped[datetime | None] = mapped_column(
        DateTime(timezone=True), nullable=True
    )


class UnitEvidence(Base):
    """Bằng chứng hành vi cho một unit (append-only, không sửa/xoá)."""

    __tablename__ = "unit_evidence"
    __table_args__ = (
        CheckConstraint("level BETWEEN 1 AND 3", name="ck_unit_evidence_level"),
        CheckConstraint(
            "source IN ('diagnostic', 'prove', 'project_interview')",
            name="ck_unit_evidence_source",
        ),
        CheckConstraint(
            "length(trim(replace(replace(replace(rationale, char(9), ''), char(10), ''), char(13), ''))) > 0", name="ck_unit_evidence_rationale_nonempty"
        ),
        Index("ix_unit_evidence_unit_observed", "unit_id", "observed_at"),
    )

    id: Mapped[int] = mapped_column(Integer, primary_key=True, autoincrement=True)
    unit_id: Mapped[str] = mapped_column(
        String(100), ForeignKey("units.id"), nullable=False
    )
    level: Mapped[int] = mapped_column(Integer, nullable=False)
    observed_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True), nullable=False, default=utcnow
    )
    source: Mapped[str] = mapped_column(String(30), nullable=False)
    attempt_id: Mapped[int | None] = mapped_column(
        Integer, ForeignKey("attempts.id"), nullable=True
    )
    interview_id: Mapped[int | None] = mapped_column(Integer, nullable=True)
    rationale: Mapped[str] = mapped_column(Text, nullable=False)
    criteria_json: Mapped[list] = mapped_column(JSON, nullable=False, default=list)


class SessionDraft(Base):
    """Nháp phiên học của một unit (một dòng / unit)."""

    __tablename__ = "session_drafts"

    unit_id: Mapped[str] = mapped_column(
        String(100), ForeignKey("units.id"), primary_key=True
    )
    state_json: Mapped[dict] = mapped_column(JSON, nullable=False, default=dict)
    updated_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True), nullable=False, default=utcnow
    )


class Debt(Base):
    """Nợ kiến thức / lỗ hổng cần xử lý sau."""

    __tablename__ = "debts"
    __table_args__ = (
        CheckConstraint(
            "status IN ('open', 'resolved', 'dismissed')", name="ck_debts_status"
        ),
        CheckConstraint(
            "length(trim(replace(replace(replace(title, char(9), ''), char(10), ''), char(13), ''))) > 0", name="ck_debts_title_nonempty"
        ),
        CheckConstraint(
            "length(trim(replace(replace(replace(origin, char(9), ''), char(10), ''), char(13), ''))) > 0", name="ck_debts_origin_nonempty"
        ),
        Index("ix_debts_unit_status", "unit_id", "status"),
    )

    id: Mapped[int] = mapped_column(Integer, primary_key=True, autoincrement=True)
    unit_id: Mapped[str | None] = mapped_column(
        String(100), ForeignKey("units.id"), nullable=True
    )
    title: Mapped[str] = mapped_column(String(200), nullable=False)
    note: Mapped[str | None] = mapped_column(Text, nullable=True)
    origin: Mapped[str] = mapped_column(String(50), nullable=False)
    status: Mapped[str] = mapped_column(
        String(20), nullable=False, default="open", server_default="open"
    )
    created_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True), nullable=False, default=utcnow
    )
    resolved_at: Mapped[datetime | None] = mapped_column(
        DateTime(timezone=True), nullable=True
    )
