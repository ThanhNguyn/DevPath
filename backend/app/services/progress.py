"""Nghiệp vụ bằng chứng & suy diễn trạng thái unit.

- Bằng chứng là append-only: chỉ có `append_evidence`, không có hàm sửa/xoá;
  ORM event chặn update/delete `UnitEvidence`.
- Trạng thái hiển thị của unit được suy diễn từ dữ liệu, không lưu trùng.
"""

from __future__ import annotations

from dataclasses import dataclass
from datetime import datetime, timezone
from typing import Any

from sqlalchemy import event, func, select
from sqlalchemy.orm import Session

from app.models import Attempt, Debt, SessionDraft, Unit, UnitEvidence, utcnow

VALID_LEVELS = (1, 2, 3)
VALID_SOURCES = ("diagnostic", "prove", "project_interview")

LEARNING_STATUSES = (
    "placed_out",
    "evidenced",
    "in_progress",
    "debt",
    "proposed",
    "not_started",
)


class EvidenceError(ValueError):
    """Lỗi validate bằng chứng hoặc vi phạm append-only."""


@dataclass(frozen=True)
class UnitProgress:
    unit_id: str
    current_level: int
    last_observed_at: datetime | None
    learning_status: str


def _to_utc_naive(value: datetime) -> datetime:
    if value.tzinfo is None:
        return value
    return value.astimezone(timezone.utc).replace(tzinfo=None)


def append_evidence(
    db: Session,
    *,
    unit_id: str,
    level: int,
    source: str,
    rationale: str,
    criteria: list[Any] | None = None,
    observed_at: datetime | None = None,
    attempt_id: int | None = None,
    interview_id: int | None = None,
) -> UnitEvidence:
    """Thêm một bằng chứng mới (append-only). Chỉ add + flush, không tự commit.

    Validate toàn bộ trước khi thêm; lỗi raise `EvidenceError`.
    `observed_at` dạng naive được hiểu là UTC; dạng có timezone được đổi về UTC naive.
    """
    unit = db.get(Unit, unit_id)
    if unit is None:
        raise EvidenceError(f"Unit '{unit_id}' không tồn tại.")

    if isinstance(level, bool) or not isinstance(level, int) or level not in VALID_LEVELS:
        raise EvidenceError("level phải là số nguyên 1, 2 hoặc 3.")

    if source not in VALID_SOURCES:
        raise EvidenceError(
            f"source không hợp lệ; phải là một trong {', '.join(VALID_SOURCES)}."
        )

    if not isinstance(rationale, str) or not rationale.strip():
        raise EvidenceError("rationale không được rỗng.")

    if attempt_id is not None:
        attempt = db.get(Attempt, attempt_id)
        if attempt is None:
            raise EvidenceError(f"Attempt {attempt_id} không tồn tại.")
        if attempt.unit_id != unit_id:
            raise EvidenceError(
                f"Attempt {attempt_id} thuộc unit '{attempt.unit_id}', không thuộc '{unit_id}'."
            )

    if observed_at is None:
        observed = utcnow()
    else:
        if not isinstance(observed_at, datetime):
            raise EvidenceError("observed_at phải là datetime.")
        observed = _to_utc_naive(observed_at)

    if criteria is None:
        criteria_value: list[Any] = []
    elif isinstance(criteria, list):
        criteria_value = criteria
    else:
        raise EvidenceError("criteria phải là list hoặc None.")

    evidence = UnitEvidence(
        unit_id=unit_id,
        level=level,
        observed_at=observed,
        source=source,
        attempt_id=attempt_id,
        interview_id=interview_id,
        rationale=rationale,
        criteria_json=list(criteria_value),
    )
    db.add(evidence)
    db.flush()
    return evidence


@event.listens_for(UnitEvidence, "before_update")
def _block_evidence_update(mapper: Any, connection: Any, target: UnitEvidence) -> None:
    raise EvidenceError("unit_evidence là append-only: không được sửa bằng chứng.")


@event.listens_for(UnitEvidence, "before_delete")
def _block_evidence_delete(mapper: Any, connection: Any, target: UnitEvidence) -> None:
    raise EvidenceError("unit_evidence là append-only: không được xoá bằng chứng.")


def derive_unit_status(
    unit: Unit,
    *,
    current_level: int,
    has_diagnostic_target: bool,
    has_draft: bool,
    has_graded_unmet_prove: bool,
    has_open_debt: bool,
) -> str:
    """Suy diễn trạng thái hiển thị theo thứ tự ưu tiên đã chốt (Q1).

    placed_out → evidenced → in_progress → debt → proposed → not_started.
    """
    if has_diagnostic_target:
        return "placed_out"
    if current_level >= 1:
        return "evidenced"
    if has_draft or has_graded_unmet_prove:
        return "in_progress"
    if has_open_debt and current_level == 0:
        return "debt"
    if unit.status == "proposed":
        return "proposed"
    return "not_started"


def _compute_progress(db: Session, unit: Unit) -> UnitProgress:
    max_level, max_observed = db.execute(
        select(func.max(UnitEvidence.level), func.max(UnitEvidence.observed_at)).where(
            UnitEvidence.unit_id == unit.id
        )
    ).one()
    current_level = int(max_level) if max_level is not None else 0

    has_diagnostic_target = (
        db.execute(
            select(UnitEvidence.id)
            .where(
                UnitEvidence.unit_id == unit.id,
                UnitEvidence.source == "diagnostic",
                UnitEvidence.level >= unit.target_level,
            )
            .limit(1)
        ).first()
        is not None
    )

    has_draft = db.get(SessionDraft, unit.id) is not None

    graded_results = db.scalars(
        select(Attempt.result_json).where(
            Attempt.unit_id == unit.id,
            Attempt.kind == "prove",
            Attempt.status == "graded",
        )
    ).all()
    has_graded_unmet_prove = False
    for result in graded_results:
        awarded = result.get("level_awarded") if isinstance(result, dict) else None
        met_target = type(awarded) is int and awarded >= unit.target_level
        if not met_target:
            has_graded_unmet_prove = True
            break

    has_open_debt = (
        db.execute(
            select(Debt.id)
            .where(Debt.unit_id == unit.id, Debt.status == "open")
            .limit(1)
        ).first()
        is not None
    )

    status = derive_unit_status(
        unit,
        current_level=current_level,
        has_diagnostic_target=has_diagnostic_target,
        has_draft=has_draft,
        has_graded_unmet_prove=has_graded_unmet_prove,
        has_open_debt=has_open_debt,
    )
    return UnitProgress(
        unit_id=unit.id,
        current_level=current_level,
        last_observed_at=max_observed,
        learning_status=status,
    )


def get_unit_progress(db: Session, unit_id: str) -> UnitProgress | None:
    """Tiến độ suy diễn của một unit; unit không tồn tại → None."""
    unit = db.get(Unit, unit_id)
    if unit is None:
        return None
    return _compute_progress(db, unit)


def list_unit_progress(db: Session, module: str | None = None) -> list[UnitProgress]:
    """Tiến độ suy diễn của các unit, sắp theo module, order_hint, id."""
    stmt = select(Unit).order_by(Unit.module, Unit.order_hint, Unit.id)
    if module is not None:
        stmt = stmt.where(Unit.module == module)
    units = db.scalars(stmt).all()
    return [_compute_progress(db, unit) for unit in units]
