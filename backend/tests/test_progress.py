from datetime import datetime, timedelta, timezone
from types import SimpleNamespace

import pytest
from sqlalchemy import create_engine, func, select
from sqlalchemy.orm import Session

from app.models import Attempt, Base, Debt, SessionDraft, Unit, UnitEvidence, utcnow
from app.services.progress import (
    EvidenceError,
    UnitProgress,
    append_evidence,
    derive_unit_status,
    get_unit_progress,
    list_unit_progress,
)


@pytest.fixture
def db(tmp_path):
    engine = create_engine(f"sqlite:///{(tmp_path / 'progress.db').as_posix()}")
    Base.metadata.create_all(engine)
    with Session(engine) as session:
        yield session
    engine.dispose()


def add_unit(
    db: Session,
    unit_id: str = "py-a",
    *,
    module: str = "python-foundations",
    order_hint: int = 1,
    target_level: int = 2,
    status: str = "active",
) -> Unit:
    unit = Unit(
        id=unit_id,
        module=module,
        order_hint=order_hint,
        title=f"Unit {unit_id}",
        summary="Tóm tắt",
        domain="python",
        target_level=target_level,
        prereq_ids=[],
        status=status,
    )
    db.add(unit)
    db.commit()
    return unit


# ---------- derive_unit_status (hàm thuần) ----------


def _status(**overrides):
    params = {
        "unit": SimpleNamespace(status="active"),
        "current_level": 0,
        "has_diagnostic_target": False,
        "has_draft": False,
        "has_graded_unmet_prove": False,
        "has_open_debt": False,
    }
    params.update(overrides)
    return derive_unit_status(**params)


def test_derive_status_all_six_values() -> None:
    assert _status() == "not_started"
    assert _status(unit=SimpleNamespace(status="proposed")) == "proposed"
    assert _status(has_open_debt=True) == "debt"
    assert _status(has_draft=True) == "in_progress"
    assert _status(has_graded_unmet_prove=True) == "in_progress"
    assert _status(current_level=1) == "evidenced"
    assert _status(has_diagnostic_target=True, current_level=2) == "placed_out"


def test_derive_status_priority_order() -> None:
    # placed_out đứng đầu, thắng mọi cờ khác.
    assert (
        _status(
            current_level=3,
            has_diagnostic_target=True,
            has_draft=True,
            has_graded_unmet_prove=True,
            has_open_debt=True,
            unit=SimpleNamespace(status="proposed"),
        )
        == "placed_out"
    )
    # evidenced thắng draft / prove chưa đạt / nợ / proposed.
    for extras in (
        {"has_draft": True},
        {"has_graded_unmet_prove": True},
        {"has_open_debt": True},
        {"unit": SimpleNamespace(status="proposed")},
        {"has_open_debt": True, "has_draft": True},
    ):
        assert _status(current_level=1, **extras) == "evidenced"
    # in_progress thắng debt / proposed.
    assert (
        _status(
            has_draft=True,
            has_open_debt=True,
            unit=SimpleNamespace(status="proposed"),
        )
        == "in_progress"
    )
    assert (
        _status(
            has_graded_unmet_prove=True,
            has_open_debt=True,
            unit=SimpleNamespace(status="proposed"),
        )
        == "in_progress"
    )
    # debt thắng proposed.
    assert (
        _status(has_open_debt=True, unit=SimpleNamespace(status="proposed")) == "debt"
    )
    # debt chỉ khi current_level = 0 (dù current_level > 0 đã bị evidenced chặn trước).
    assert _status(current_level=1, has_open_debt=True) == "evidenced"
    assert _status(current_level=0, has_open_debt=True) == "debt"


# ---------- Tiến độ suy diễn từ DB ----------


def test_no_evidence_and_unknown_unit(db: Session) -> None:
    add_unit(db)
    progress = get_unit_progress(db, "py-a")
    assert progress == UnitProgress(
        unit_id="py-a",
        current_level=0,
        last_observed_at=None,
        learning_status="not_started",
    )
    assert get_unit_progress(db, "khong-co") is None
    assert list_unit_progress(db) == [progress]
    assert list_unit_progress(db, module="khac") == []


def test_current_level_is_max_and_never_drops(db: Session) -> None:
    add_unit(db, target_level=2)
    t1 = datetime(2026, 1, 2, 10, 0, 0)
    t2 = datetime(2026, 1, 3, 10, 0, 0)
    t0 = datetime(2026, 1, 1, 10, 0, 0)

    append_evidence(
        db, unit_id="py-a", level=3, source="prove", rationale="cao", observed_at=t1
    )
    db.commit()
    append_evidence(
        db, unit_id="py-a", level=1, source="prove", rationale="thấp hơn", observed_at=t2
    )
    db.commit()
    progress = get_unit_progress(db, "py-a")
    assert progress.current_level == 3  # không tụt dù thêm bậc thấp hơn
    assert progress.last_observed_at == t2  # max observed_at
    assert progress.learning_status == "evidenced"

    # Thêm bằng chứng quan sát sớm hơn → last_observed_at không đổi.
    append_evidence(
        db, unit_id="py-a", level=2, source="project_interview", rationale="cũ", observed_at=t0
    )
    db.commit()
    progress = get_unit_progress(db, "py-a")
    assert progress.current_level == 3
    assert progress.last_observed_at == t2


def test_diagnostic_placed_out_only_when_reaches_target(db: Session) -> None:
    add_unit(db, "py-a", target_level=2)
    add_unit(db, "py-b", target_level=3)

    append_evidence(db, unit_id="py-a", level=2, source="diagnostic", rationale="đạt")
    append_evidence(db, unit_id="py-b", level=2, source="diagnostic", rationale="chưa đạt")
    db.commit()

    assert get_unit_progress(db, "py-a").learning_status == "placed_out"
    progress_b = get_unit_progress(db, "py-b")
    assert progress_b.current_level == 2
    assert progress_b.learning_status == "evidenced"


def test_draft_marks_in_progress(db: Session) -> None:
    add_unit(db)
    db.add(SessionDraft(unit_id="py-a", state_json={"step": "learn"}))
    db.commit()
    assert get_unit_progress(db, "py-a").learning_status == "in_progress"


@pytest.mark.parametrize(
    ("result_json", "expected"),
    [
        ({"level_awarded": 1}, "in_progress"),  # chưa đạt target 2
        ({"level_awarded": 0}, "in_progress"),
        ({"level_awarded": 2}, "not_started"),  # đạt target nhưng chưa có evidence
        ({"level_awarded": 3}, "not_started"),
        (None, "in_progress"),
        ({}, "in_progress"),
        ({"level_awarded": "2"}, "in_progress"),
        ({"level_awarded": True}, "in_progress"),  # bool không phải số nguyên hợp lệ
        ({"level_awarded": 2.0}, "in_progress"),  # float không phải số nguyên
        (["level_awarded", 2], "in_progress"),  # result_json không phải dict
        ("level_awarded=2", "in_progress"),
    ],
)
def test_graded_prove_rule(db: Session, result_json, expected: str) -> None:
    add_unit(db, target_level=2)
    db.add(
        Attempt(
            unit_id="py-a",
            kind="prove",
            attempt_no=1,
            status="graded",
            result_json=result_json,
        )
    )
    db.commit()
    assert get_unit_progress(db, "py-a").learning_status == expected


def test_multiple_graded_proves_any_unmet_triggers_in_progress(db: Session) -> None:
    add_unit(db, target_level=2)
    db.add(
        Attempt(
            unit_id="py-a",
            kind="prove",
            attempt_no=1,
            status="graded",
            result_json={"level_awarded": 2},
        )
    )
    db.commit()
    assert get_unit_progress(db, "py-a").learning_status == "not_started"

    db.add(
        Attempt(
            unit_id="py-a",
            kind="prove",
            attempt_no=2,
            status="graded",
            result_json={"level_awarded": 1},
        )
    )
    db.commit()
    assert get_unit_progress(db, "py-a").learning_status == "in_progress"


def test_non_triggering_attempts(db: Session) -> None:
    add_unit(db, target_level=2)
    # abandoned / in_progress / warmup / diagnostic / detour_micro không kích hoạt in_progress.
    attempts = [
        ("prove", 1, "abandoned", {"level_awarded": 1}),
        ("prove", 2, "in_progress", {"level_awarded": 1}),
        ("warmup", 1, "graded", {"level_awarded": 0}),
        ("diagnostic", 1, "graded", {"level_awarded": 0}),
        ("detour_micro", 1, "graded", {"level_awarded": 0}),
    ]
    for kind, attempt_no, status, result in attempts:
        db.add(
            Attempt(
                unit_id="py-a",
                kind=kind,
                attempt_no=attempt_no,
                status=status,
                result_json=result,
            )
        )
    db.commit()
    progress = get_unit_progress(db, "py-a")
    assert progress.current_level == 0
    assert progress.learning_status == "not_started"


def test_debt_rules(db: Session) -> None:
    add_unit(db, "py-open", target_level=2)
    add_unit(db, "py-resolved", target_level=2)
    add_unit(db, "py-dismissed", target_level=2)
    add_unit(db, "py-with-evidence", target_level=2)
    add_unit(db, "py-unlinked", target_level=2)

    db.add(Debt(unit_id="py-open", title="Nợ mở", origin="prove_failed"))
    db.add(
        Debt(
            unit_id="py-resolved",
            title="Nợ đã xử lý",
            origin="prove_failed",
            status="resolved",
        )
    )
    db.add(
        Debt(
            unit_id="py-dismissed",
            title="Nợ bỏ qua",
            origin="manual",
            status="dismissed",
        )
    )
    db.add(Debt(unit_id=None, title="Nợ chung", origin="manual"))
    append_evidence(
        db, unit_id="py-with-evidence", level=1, source="prove", rationale="có bằng chứng"
    )
    db.add(Debt(unit_id="py-with-evidence", title="Nợ nhẹ", origin="warmup_missed"))
    db.commit()

    assert get_unit_progress(db, "py-open").learning_status == "debt"
    assert get_unit_progress(db, "py-resolved").learning_status == "not_started"
    assert get_unit_progress(db, "py-dismissed").learning_status == "not_started"
    assert get_unit_progress(db, "py-unlinked").learning_status == "not_started"
    assert get_unit_progress(db, "py-with-evidence").learning_status == "evidenced"


def test_proposed_unit_status(db: Session) -> None:
    add_unit(db, "py-a", status="proposed")
    assert get_unit_progress(db, "py-a").learning_status == "proposed"

    append_evidence(db, unit_id="py-a", level=1, source="prove", rationale="có")
    db.commit()
    assert get_unit_progress(db, "py-a").learning_status == "evidenced"


def test_list_unit_progress_order_and_filter(db: Session) -> None:
    add_unit(db, "z-b", module="m-b", order_hint=1)
    add_unit(db, "b-x", module="m-a", order_hint=2)
    add_unit(db, "c-y", module="m-a", order_hint=1)
    add_unit(db, "a-z", module="m-a", order_hint=1)

    all_progress = list_unit_progress(db)
    assert [p.unit_id for p in all_progress] == ["a-z", "c-y", "b-x", "z-b"]
    assert all(isinstance(p, UnitProgress) for p in all_progress)

    filtered = list_unit_progress(db, module="m-a")
    assert [p.unit_id for p in filtered] == ["a-z", "c-y", "b-x"]


# ---------- append_evidence ----------


def test_append_evidence_valid_and_defaults(db: Session) -> None:
    add_unit(db)
    before = utcnow()
    evidence = append_evidence(
        db,
        unit_id="py-a",
        level=2,
        source="prove",
        rationale="Giải thích được cơ chế",
        criteria=[{"criterion": "đúng", "met": True}],
        interview_id=7,
    )
    db.commit()
    assert evidence.id is not None
    assert evidence.unit_id == "py-a"
    assert evidence.level == 2
    assert evidence.source == "prove"
    assert evidence.rationale == "Giải thích được cơ chế"
    assert evidence.criteria_json == [{"criterion": "đúng", "met": True}]
    assert evidence.interview_id == 7
    assert evidence.attempt_id is None
    assert evidence.observed_at.tzinfo is None
    assert evidence.observed_at >= before

    minimal = append_evidence(
        db, unit_id="py-a", level=1, source="diagnostic", rationale="nhẹ"
    )
    db.commit()
    assert minimal.criteria_json == []

    aware = datetime(2026, 1, 5, 9, 0, tzinfo=timezone(timedelta(hours=7)))
    evidence_aware = append_evidence(
        db,
        unit_id="py-a",
        level=3,
        source="project_interview",
        rationale="vấn đáp đạt",
        observed_at=aware,
    )
    db.commit()
    assert evidence_aware.observed_at == datetime(2026, 1, 5, 2, 0)
    assert evidence_aware.observed_at.tzinfo is None


def test_append_evidence_with_attempt(db: Session) -> None:
    add_unit(db, "py-a")
    add_unit(db, "py-b")
    attempt_a = Attempt(unit_id="py-a", kind="prove", attempt_no=1, status="graded")
    attempt_b = Attempt(unit_id="py-b", kind="prove", attempt_no=1, status="graded")
    db.add_all([attempt_a, attempt_b])
    db.commit()

    evidence = append_evidence(
        db,
        unit_id="py-a",
        level=2,
        source="prove",
        rationale="đạt",
        attempt_id=attempt_a.id,
    )
    db.commit()
    assert evidence.attempt_id == attempt_a.id

    with pytest.raises(EvidenceError):
        append_evidence(
            db,
            unit_id="py-a",
            level=2,
            source="prove",
            rationale="sai unit",
            attempt_id=attempt_b.id,
        )


def test_append_evidence_validation(db: Session) -> None:
    add_unit(db)
    attempt = Attempt(unit_id="py-a", kind="prove", attempt_no=1)
    db.add(attempt)
    db.commit()

    invalid_cases = [
        dict(unit_id="khong-co", level=1, source="prove", rationale="ok"),
        dict(unit_id="py-a", level=0, source="prove", rationale="ok"),
        dict(unit_id="py-a", level=4, source="prove", rationale="ok"),
        dict(unit_id="py-a", level=True, source="prove", rationale="ok"),
        dict(unit_id="py-a", level="1", source="prove", rationale="ok"),
        dict(unit_id="py-a", level=1, source="self_report", rationale="ok"),
        dict(unit_id="py-a", level=1, source="prove", rationale=""),
        dict(unit_id="py-a", level=1, source="prove", rationale="   "),
        dict(unit_id="py-a", level=1, source="prove", rationale="\t\n"),
        dict(unit_id="py-a", level=1, source="prove", rationale=None),
        dict(unit_id="py-a", level=1, source="prove", rationale="ok", attempt_id=9999),
        dict(unit_id="py-a", level=1, source="prove", rationale="ok", criteria="x"),
        dict(
            unit_id="py-a",
            level=1,
            source="prove",
            rationale="ok",
            observed_at="2026-01-01",
        ),
    ]
    for kwargs in invalid_cases:
        with pytest.raises(EvidenceError):
            append_evidence(db, **kwargs)

    assert db.scalar(select(func.count()).select_from(UnitEvidence)) == 0

    # Attempt thuộc unit khác cũng bị từ chối.
    add_unit(db, "py-b")
    attempt_b = Attempt(unit_id="py-b", kind="prove", attempt_no=1)
    db.add(attempt_b)
    db.commit()
    with pytest.raises(EvidenceError):
        append_evidence(
            db,
            unit_id="py-a",
            level=1,
            source="prove",
            rationale="ok",
            attempt_id=attempt_b.id,
        )
    assert db.scalar(select(func.count()).select_from(UnitEvidence)) == 0


def test_append_evidence_rollback_leaves_no_row(db: Session) -> None:
    add_unit(db)
    append_evidence(db, unit_id="py-a", level=2, source="prove", rationale="tạm")
    db.rollback()
    assert db.scalar(select(func.count()).select_from(UnitEvidence)) == 0


def test_orm_blocks_evidence_update_and_delete(db: Session) -> None:
    add_unit(db)
    evidence = append_evidence(
        db, unit_id="py-a", level=2, source="prove", rationale="gốc"
    )
    db.commit()
    evidence_id = evidence.id

    evidence.level = 3
    with pytest.raises(EvidenceError):
        db.commit()
    db.rollback()

    reloaded = db.get(UnitEvidence, evidence_id)
    assert reloaded is not None
    assert reloaded.level == 2
    assert reloaded.rationale == "gốc"

    db.delete(reloaded)
    with pytest.raises(EvidenceError):
        db.commit()
    db.rollback()

    still_there = db.get(UnitEvidence, evidence_id)
    assert still_there is not None
    assert db.scalar(select(func.count()).select_from(UnitEvidence)) == 1
