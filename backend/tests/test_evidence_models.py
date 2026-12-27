import os
import sqlite3
import subprocess
import sys
from datetime import datetime
from pathlib import Path

import pytest
from sqlalchemy import create_engine
from sqlalchemy.exc import IntegrityError
from sqlalchemy.orm import Session

from app.models import Attempt, Base, Debt, SessionDraft, Unit, UnitEvidence, utcnow

BACKEND_DIR = Path(__file__).resolve().parents[1]
M1_REVISION = "ad805d8f0bca"


def _run_alembic(db_path: Path, *args: str) -> subprocess.CompletedProcess[str]:
    env = os.environ.copy()
    env["DATABASE_URL"] = f"sqlite:///{db_path.as_posix()}"
    return subprocess.run(
        [sys.executable, "-m", "alembic", *args],
        cwd=BACKEND_DIR,
        env=env,
        capture_output=True,
        text=True,
    )


def _tables(db_path: Path) -> set[str]:
    with sqlite3.connect(db_path) as conn:
        return {row[0] for row in conn.execute("select name from sqlite_master where type='table'")}


M2_TABLES = {"attempts", "unit_evidence", "session_drafts", "debts"}


def test_migration_creates_expected_schema_and_preserves_units(tmp_path: Path) -> None:
    db_path = tmp_path / "m2.db"

    baseline = _run_alembic(db_path, "upgrade", M1_REVISION)
    assert baseline.returncode == 0, baseline.stderr
    assert "units" in _tables(db_path)
    assert not (M2_TABLES & _tables(db_path))

    # Có sẵn dữ liệu M1 trước khi migrate lên M2.
    with sqlite3.connect(db_path) as conn:
        conn.execute(
            "insert into units (id, module, order_hint, title, summary, domain, target_level,"
            " prereq_ids, created_at) values (?, ?, ?, ?, ?, ?, ?, ?, ?)",
            ("py-a", "python-foundations", 1, "A", "Tóm tắt", "python", 2, "[]", "2026-12-22"),
        )
        conn.commit()

    upgrade = _run_alembic(db_path, "upgrade", "head")
    assert upgrade.returncode == 0, upgrade.stderr
    assert M2_TABLES <= _tables(db_path)

    with sqlite3.connect(db_path) as conn:
        assert conn.execute("select id, title from units").fetchall() == [("py-a", "A")]

        attempt_cols = {row[1]: row for row in conn.execute("pragma table_info(attempts)")}
        assert set(attempt_cols) == {
            "id", "unit_id", "kind", "attempt_no", "status", "tasks_json",
            "answers_json", "result_json", "created_at", "graded_at",
        }
        assert attempt_cols["id"][5] == 1
        assert attempt_cols["status"][4] == "'in_progress'"
        nullable_attempt = {name for name, col in attempt_cols.items() if col[3] == 0}
        assert nullable_attempt == {"result_json", "graded_at"}

        evidence_cols = {row[1]: row for row in conn.execute("pragma table_info(unit_evidence)")}
        assert set(evidence_cols) == {
            "id", "unit_id", "level", "observed_at", "source", "attempt_id",
            "interview_id", "rationale", "criteria_json",
        }
        nullable_evidence = {name for name, col in evidence_cols.items() if col[3] == 0}
        assert nullable_evidence == {"attempt_id", "interview_id"}

        draft_cols = {row[1]: row for row in conn.execute("pragma table_info(session_drafts)")}
        assert set(draft_cols) == {"unit_id", "state_json", "updated_at"}
        assert draft_cols["unit_id"][5] == 1

        debt_cols = {row[1]: row for row in conn.execute("pragma table_info(debts)")}
        assert set(debt_cols) == {
            "id", "unit_id", "title", "note", "origin", "status", "created_at", "resolved_at",
        }
        assert debt_cols["status"][4] == "'open'"
        nullable_debt = {name for name, col in debt_cols.items() if col[3] == 0}
        assert nullable_debt == {"unit_id", "note", "resolved_at"}

        # FK
        fk_attempt = conn.execute("pragma foreign_key_list(attempts)").fetchall()
        assert {(row[2], row[3], row[4]) for row in fk_attempt} == {("units", "unit_id", "id")}
        fk_evidence = conn.execute("pragma foreign_key_list(unit_evidence)").fetchall()
        assert {(row[2], row[3], row[4]) for row in fk_evidence} == {
            ("units", "unit_id", "id"),
            ("attempts", "attempt_id", "id"),
        }
        fk_draft = conn.execute("pragma foreign_key_list(session_drafts)").fetchall()
        assert {(row[2], row[3], row[4]) for row in fk_draft} == {("units", "unit_id", "id")}
        fk_debt = conn.execute("pragma foreign_key_list(debts)").fetchall()
        assert {(row[2], row[3], row[4]) for row in fk_debt} == {("units", "unit_id", "id")}

        # Index
        evidence_idx = {
            row[1]: [c[2] for c in conn.execute(f"pragma index_info('{row[1]}')")]
            for row in conn.execute("pragma index_list(unit_evidence)")
            if row[1] == "ix_unit_evidence_unit_observed"
        }
        assert evidence_idx == {"ix_unit_evidence_unit_observed": ["unit_id", "observed_at"]}
        debt_idx = {
            row[1]: [c[2] for c in conn.execute(f"pragma index_info('{row[1]}')")]
            for row in conn.execute("pragma index_list(debts)")
            if row[1] == "ix_debts_unit_status"
        }
        assert debt_idx == {"ix_debts_unit_status": ["unit_id", "status"]}

    drift = _run_alembic(db_path, "check")
    assert drift.returncode == 0, drift.stderr

    downgrade = _run_alembic(db_path, "downgrade", "-1")
    assert downgrade.returncode == 0, downgrade.stderr
    assert not (M2_TABLES & _tables(db_path))
    assert "units" in _tables(db_path)
    with sqlite3.connect(db_path) as conn:
        assert conn.execute("select id from units").fetchall() == [("py-a",)]

    reupgrade = _run_alembic(db_path, "upgrade", "head")
    assert reupgrade.returncode == 0, reupgrade.stderr
    assert M2_TABLES <= _tables(db_path)


def test_migration_check_and_unique_constraints(tmp_path: Path) -> None:
    db_path = tmp_path / "constraints.db"
    assert _run_alembic(db_path, "upgrade", "head").returncode == 0

    with sqlite3.connect(db_path) as conn:
        conn.execute(
            "insert into units (id, module, order_hint, title, summary, domain, target_level,"
            " prereq_ids, created_at) values"
            " ('py-a', 'python-foundations', 1, 'A', 'x', 'python', 2, '[]', '2026-12-22')"
        )

        def insert_attempt(unit_id="py-a", kind="prove", attempt_no=1, status="in_progress"):
            conn.execute(
                "insert into attempts (unit_id, kind, attempt_no, status, tasks_json,"
                " answers_json, created_at) values (?, ?, ?, ?, '[]', '{}', '2026-12-22')",
                (unit_id, kind, attempt_no, status),
            )

        insert_attempt()
        # UNIQUE (unit_id, kind, attempt_no)
        with pytest.raises(sqlite3.IntegrityError):
            insert_attempt(attempt_no=1)
        # Cùng attempt_no nhưng khác kind thì hợp lệ.
        insert_attempt(kind="warmup", attempt_no=1)
        insert_attempt(kind="prove", attempt_no=2)
        # CHECK kind / status / attempt_no > 0
        for bad_kind in ("unknown", ""):
            with pytest.raises(sqlite3.IntegrityError):
                insert_attempt(kind=bad_kind, attempt_no=3)
        with pytest.raises(sqlite3.IntegrityError):
            insert_attempt(status="done", attempt_no=3)
        with pytest.raises(sqlite3.IntegrityError):
            insert_attempt(attempt_no=0)
        with pytest.raises(sqlite3.IntegrityError):
            insert_attempt(attempt_no=-1)
        conn.rollback()
        # insert_attempt ở trên đã rollback cả bảng; dựng lại dữ liệu sạch.
        conn.execute(
            "insert into units (id, module, order_hint, title, summary, domain, target_level,"
            " prereq_ids, created_at) values"
            " ('py-a', 'python-foundations', 1, 'A', 'x', 'python', 2, '[]', '2026-12-22')"
        )
        insert_attempt()
        conn.execute(
            "insert into unit_evidence (unit_id, level, observed_at, source, rationale,"
            " criteria_json) values"
            " ('py-a', 2, '2026-12-22', 'prove', 'Giải thích đúng', '[]')"
        )

        def insert_evidence(level=2, source="prove", rationale="ok"):
            conn.execute(
                "insert into unit_evidence (unit_id, level, observed_at, source, rationale,"
                " criteria_json) values ('py-a', ?, '2026-12-22', ?, ?, '[]')",
                (level, source, rationale),
            )

        # CHECK level 1..3
        for bad_level in (0, 4, -1):
            with pytest.raises(sqlite3.IntegrityError):
                insert_evidence(level=bad_level)
        # CHECK source
        with pytest.raises(sqlite3.IntegrityError):
            insert_evidence(source="self_report")
        # rationale không rỗng
        for bad_rationale in ("", "   ", " \t\n\r "):
            with pytest.raises(sqlite3.IntegrityError):
                insert_evidence(rationale=bad_rationale)
        # level/source hợp lệ
        insert_evidence(level=1, source="diagnostic")
        insert_evidence(level=3, source="project_interview")

        conn.execute(
            "insert into session_drafts (unit_id, state_json, updated_at)"
            " values ('py-a', '{}', '2026-12-22')"
        )
        with pytest.raises(sqlite3.IntegrityError):
            conn.execute(
                "insert into session_drafts (unit_id, state_json, updated_at)"
                " values ('py-a', '{}', '2026-12-22')"
            )

        def insert_debt(title="Nợ", origin="prove_failed", status=None):
            if status is None:
                conn.execute(
                    "insert into debts (unit_id, title, origin, created_at)"
                    " values ('py-a', ?, ?, '2026-12-22')",
                    (title, origin),
                )
            else:
                conn.execute(
                    "insert into debts (unit_id, title, origin, status, created_at)"
                    " values ('py-a', ?, ?, ?, '2026-12-22')",
                    (title, origin, status),
                )

        insert_debt()
        row = conn.execute("select status from debts").fetchone()
        assert row == ("open",)
        # origin tự do (không CHECK danh sách) nhưng không rỗng
        insert_debt(origin="bat_ky_nguon_nao")
        with pytest.raises(sqlite3.IntegrityError):
            insert_debt(origin="")
        for blank in ("", "   ", " \t\n\r "):
            with pytest.raises(sqlite3.IntegrityError):
                insert_debt(origin=blank)
            with pytest.raises(sqlite3.IntegrityError):
                insert_debt(title=blank)
        with pytest.raises(sqlite3.IntegrityError):
            insert_debt(status="done")
        conn.rollback()


def test_models_roundtrip_and_defaults(tmp_path: Path) -> None:
    engine = create_engine(f"sqlite:///{(tmp_path / 'models.db').as_posix()}")
    Base.metadata.create_all(engine)

    with Session(engine) as session:
        session.add(
            Unit(
                id="py-a",
                module="python-foundations",
                order_hint=1,
                title="Unit A",
                summary="Tóm tắt A",
                domain="python",
                target_level=2,
            )
        )
        attempt = Attempt(unit_id="py-a", kind="prove", attempt_no=1)
        session.add(attempt)
        session.flush()
        evidence = UnitEvidence(
            unit_id="py-a",
            level=2,
            source="prove",
            attempt_id=attempt.id,
            rationale="Tái tạo được ví dụ",
            criteria_json=[{"criterion": "đúng", "met": True}],
        )
        session.add(evidence)
        session.add(SessionDraft(unit_id="py-a", state_json={"step": "prove"}))
        session.add(Debt(unit_id="py-a", title="Thiếu decorator", origin="prove_failed"))
        session.commit()

    with Session(engine) as session:
        attempt = session.query(Attempt).one()
        assert attempt.status == "in_progress"
        assert attempt.tasks_json == []
        assert attempt.answers_json == {}
        assert attempt.result_json is None
        assert attempt.graded_at is None
        assert isinstance(attempt.created_at, datetime)
        assert attempt.created_at.tzinfo is None

        evidence = session.query(UnitEvidence).one()
        assert evidence.level == 2
        assert evidence.source == "prove"
        assert evidence.attempt_id == attempt.id
        assert evidence.interview_id is None
        assert evidence.criteria_json == [{"criterion": "đúng", "met": True}]
        assert evidence.observed_at.tzinfo is None
        assert not hasattr(evidence, "updated_at")

        draft = session.get(SessionDraft, "py-a")
        assert draft is not None
        assert draft.state_json == {"step": "prove"}
        assert draft.updated_at.tzinfo is None

        debt = session.query(Debt).one()
        assert debt.status == "open"
        assert debt.note is None
        assert debt.resolved_at is None
        assert debt.created_at.tzinfo is None

    now = utcnow()
    assert now.tzinfo is None


def test_orm_rejects_invalid_values(tmp_path: Path) -> None:
    engine = create_engine(f"sqlite:///{(tmp_path / 'invalid.db').as_posix()}")
    Base.metadata.create_all(engine)
    with Session(engine) as session:
        session.add(
            Unit(
                id="py-a",
                module="python-foundations",
                order_hint=1,
                title="Unit A",
                summary="Tóm tắt A",
                domain="python",
                target_level=2,
            )
        )
        session.commit()

        session.add(Attempt(unit_id="py-a", kind="prove", attempt_no=1))
        session.commit()
        session.add(Attempt(unit_id="py-a", kind="prove", attempt_no=1))
        with pytest.raises(IntegrityError):
            session.commit()
        session.rollback()

        session.add(
            UnitEvidence(unit_id="py-a", level=4, source="prove", rationale="x")
        )
        with pytest.raises(IntegrityError):
            session.commit()
        session.rollback()

        session.add(Debt(unit_id="py-a", title="x", origin="manual", status="bad"))
        with pytest.raises(IntegrityError):
            session.commit()
        session.rollback()
