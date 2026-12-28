import { Link } from 'react-router-dom'
import { Button } from '../components/Button'
import { DemoChip } from '../components/DemoChip'
import { EmptyState } from '../components/EmptyState'
import { ErrorState } from '../components/ErrorState'
import { EvidenceRuler } from '../components/EvidenceRuler'
import { LoadingState } from '../components/LoadingState'
import { StatusChip } from '../components/StatusChip'
import { DEMO_PROJECTS, PROJECT_STATUS_LABELS, deriveProjectStatus } from '../demo/projects'
import { DEMO_TODAY, WARMUP } from '../demo/data'
import { useDemo } from '../demo/context'
import { applyDemoLayer } from '../features/units/effective'
import { useUnits } from '../features/units/queries'
import { formatUnitIndex } from '../lib/capabilityGraph'
import { levelName } from '../lib/status'

export function TodayPage() {
  const unitsQuery = useUnits()
  const {
    state,
    selectWarmup,
    checkWarmup,
    skipWarmup,
    resetWarmup,
    addWarmupDebt,
    resolveDebt,
  } = useDemo()

  const units = applyDemoLayer(unitsQuery.data ?? [], state.demoLayer)
  const mainUnit =
    units.find((unit) => unit.id === DEMO_TODAY.mainUnitId) ??
    units.find((unit) => unit.effectiveStatus === 'in_progress') ??
    units[0]

  const warmup = state.warmup
  const selectedOption = WARMUP.options.find((option) => option.id === warmup.selected)
  const correctOption = WARMUP.options.find((option) => option.id === WARMUP.correctId)
  const warmupCorrect = warmup.checked && warmup.selected === WARMUP.correctId

  const openProject = DEMO_PROJECTS[0]
  const projectProgress = state.projects[openProject.id]
  const projectStatus = deriveProjectStatus(
    openProject,
    Boolean(projectProgress?.submission),
    projectProgress?.interviewOutcome ?? 'none',
  )

  const lastCommitted = Object.entries(state.sessions)
    .filter(([, draft]) => draft.committed && draft.committedAt)
    .sort((a, b) => (a[1].committedAt ?? '').localeCompare(b[1].committedAt ?? ''))
    .at(-1)
  const lastCommittedUnit = lastCommitted
    ? units.find((unit) => unit.id === lastCommitted[0])
    : undefined

  const mainLevel = mainUnit?.effectiveLevel ?? 0
  const mainTarget = mainUnit?.target_level ?? 0
  const prereqTitles = (mainUnit?.prereq_ids ?? [])
    .map((id) => units.find((unit) => unit.id === id)?.title)
    .filter(Boolean)

  let mainReason = ''
  if (mainUnit) {
    if (mainLevel === 0) {
      mainReason =
        prereqTitles.length > 0
          ? `Đã có nền ${prereqTitles.join(', ')}. Unit này chưa có bằng chứng nào được ghi.`
          : 'Unit kế tiếp trong lộ trình Python. Chưa có bằng chứng nào được ghi.'
    } else if (mainLevel < mainTarget) {
      mainReason = `Đủ nền ${prereqTitles.join(', ') || 'tiên quyết'}. Đã có bằng chứng bậc ${mainLevel} (${levelName(mainLevel)}), còn thiếu bậc ${mainTarget} để chạm bậc đích.`
    } else {
      mainReason = `Đã đạt bậc đích ${mainTarget} (${levelName(mainTarget)}). Có thể chuyển sang unit kế tiếp.`
    }
  }

  function handleWarmupSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (warmup.selected) checkWarmup()
  }

  return (
    <>
      <section className="band band-paper today-head" aria-labelledby="today-title">
        <div className="shell">
          <div className="today-topline">
            <p className="kicker">Today · {DEMO_TODAY.dateLabel}</p>
            <DemoChip />
          </div>
          <h1 id="today-title" className="page-title">
            Việc chính hôm nay
          </h1>

          {unitsQuery.isPending ? (
            <LoadingState message="Đang tải catalog unit từ backend…" />
          ) : unitsQuery.isError ? (
            <ErrorState
              title="Không tải được catalog unit"
              description="Backend chưa chạy hoặc không phản hồi. Kiểm tra backend rồi bấm Thử lại."
              onRetry={() => void unitsQuery.refetch()}
            />
          ) : !mainUnit ? (
            <EmptyState
              title="Catalog chưa có unit nào"
              description="Backend trả về danh sách rỗng. Chạy seed catalog rồi thử lại."
              label="Dữ liệu backend thật"
              actions={<Button onClick={() => void unitsQuery.refetch()}>Thử lại</Button>}
            />
          ) : (
            <div className="main-task">
              <p className="kicker">
                Unit tiếp theo · {formatUnitIndex(mainUnit.order_hint)}/{units.length} ·{' '}
                {mainUnit.module}
              </p>
              <h2 className="main-task-title">
                <span className="hl">{mainUnit.title}</span>
              </h2>
              <p className="main-task-reason">{mainReason}</p>
              <div className="main-task-meta">
                <EvidenceRuler
                  level={mainUnit.effectiveLevel}
                  target={mainUnit.target_level}
                  size="lg"
                  showText
                />
                <StatusChip status={mainUnit.effectiveStatus} />
                <span className="meta-text">
                  Đích bậc {mainUnit.target_level} · {levelName(mainUnit.target_level)}
                </span>
              </div>
              <div className="action-row">
                <Link className="btn btn-primary" to={`/session/${mainUnit.id}`}>
                  Vào phiên học
                </Link>
                <Link className="text-link" to={`/roadmap/units/${mainUnit.id}`}>
                  Xem chi tiết unit →
                </Link>
              </div>
            </div>
          )}
        </div>
      </section>

      <section className="band band-paper today-body" aria-label="Warm-up và hàng đợi hôm nay">
        <div className="shell today-grid">
          <section className="warmup" aria-labelledby="warmup-title">
            <div className="section-head">
              <div>
                <p className="kicker">Warm-up · {WARMUP.unitTitle}</p>
                <h2 id="warmup-title" className="section-title">
                  Trả lời nhanh một câu
                </h2>
              </div>
              <span className="meta-text">Không tính giờ · bỏ qua được</span>
            </div>

            {warmup.skipped ? (
              <div className="notice" role="status">
                <p className="notice-title">Đã bỏ qua warm-up hôm nay.</p>
                <p>Không có gì bị trừ; câu hỏi này không ảnh hưởng việc chính.</p>
                <div className="action-row">
                  <Button variant="secondary" onClick={resetWarmup}>
                    Làm warm-up
                  </Button>
                </div>
              </div>
            ) : (
              <form onSubmit={handleWarmupSubmit} noValidate>
                <p className="warmup-prompt">{WARMUP.prompt}</p>
                <pre className="code-block" tabIndex={0}>
                  <code>{WARMUP.code}</code>
                </pre>
                <fieldset className="choice-set" disabled={warmup.checked}>
                  <legend className="sr-only">Chọn kết quả đúng</legend>
                  {WARMUP.options.map((option) => (
                    <label
                      key={option.id}
                      className={
                        warmup.selected === option.id ? 'choice-row is-selected' : 'choice-row'
                      }
                    >
                      <input
                        type="radio"
                        name="warmup-option"
                        value={option.id}
                        checked={warmup.selected === option.id}
                        onChange={() => selectWarmup(option.id)}
                      />
                      <span className="choice-key" aria-hidden="true">
                        {option.id.toUpperCase()}
                      </span>
                      <span className="choice-label">{option.label}</span>
                    </label>
                  ))}
                </fieldset>
                {!warmup.checked ? (
                  <div className="action-row">
                    <Button type="submit" disabled={!warmup.selected}>
                      Kiểm tra
                    </Button>
                    <Button variant="secondary" onClick={skipWarmup}>
                      Bỏ qua
                    </Button>
                  </div>
                ) : null}
              </form>
            )}

            {warmup.checked && selectedOption ? (
              <div
                className={warmupCorrect ? 'feedback is-correct' : 'feedback is-wrong'}
                role="status"
              >
                <p className="feedback-title">
                  {warmupCorrect
                    ? `Đúng. Đáp án ${correctOption?.label}.`
                    : `Chưa đúng. Đáp án đúng là ${correctOption?.label}.`}
                </p>
                <p>{WARMUP.explanation}</p>
                {!warmupCorrect ? <p className="feedback-focus">{WARMUP.focusNote}</p> : null}
                <div className="action-row">
                  {warmupCorrect ? (
                    <Button variant="secondary" onClick={resetWarmup}>
                      Làm lại
                    </Button>
                  ) : (
                    <>
                      {warmup.addedToDebt ? (
                        <span className="saved-note" role="status">
                          Đã ghi vào nợ — không chặn.
                        </span>
                      ) : (
                        <Button variant="secondary" onClick={addWarmupDebt}>
                          Ghi vào nợ
                        </Button>
                      )}
                      <Button variant="secondary" onClick={resetWarmup}>
                        Thử lại
                      </Button>
                    </>
                  )}
                  <Link className="text-link" to={`/roadmap/units/${WARMUP.unitId}`}>
                    Mở unit {WARMUP.unitTitle} →
                  </Link>
                </div>
              </div>
            ) : null}
          </section>

          <aside className="today-queue" aria-labelledby="queue-title">
            <h2 id="queue-title" className="section-title">
              Hàng đợi &amp; nợ
            </h2>

            <div className="queue-block">
              <h3 className="queue-title">
                Nợ kiến thức <span className="mono-count">{state.debts.length}</span>
              </h3>
              {state.debts.length === 0 ? (
                <p className="queue-empty">Không có nợ đang mở.</p>
              ) : (
                <ul className="queue-list">
                  {state.debts.map((item) => (
                    <li key={item.id} className="queue-item">
                      <div className="queue-item-head">
                        <Link to={`/roadmap/units/${item.unitId}`} className="queue-item-title">
                          {item.title}
                        </Link>
                        <span className="tag">{item.blocker ? 'Chặn' : 'Không chặn'}</span>
                      </div>
                      <p className="queue-item-note">{item.note}</p>
                      <button
                        type="button"
                        className="text-button"
                        onClick={() => resolveDebt(item.id)}
                      >
                        Đánh dấu đã xong
                      </button>
                    </li>
                  ))}
                </ul>
              )}
            </div>

            <div className="queue-block">
              <h3 className="queue-title">Cổng project đang làm</h3>
              <div className="queue-item-head">
                <Link to={`/projects/${openProject.id}`} className="queue-item-title">
                  {openProject.title}
                </Link>
                <span className="tag">{PROJECT_STATUS_LABELS[projectStatus]}</span>
              </div>
              <p className="queue-item-note">{openProject.summary}</p>
            </div>

            <div className="queue-block">
              <h3 className="queue-title">Roadmap có thay đổi</h3>
              <p className="queue-item-note">
                Có 1 đề xuất mới và diff cửa sổ hoạt động đang chờ bạn xem.
              </p>
              <Link className="text-link" to="/roadmap#de-xuat">
                Xem đề xuất &amp; diff trên Roadmap →
              </Link>
            </div>

            {lastCommitted && lastCommittedUnit ? (
              <div className="queue-block">
                <h3 className="queue-title">Phiên đã lưu trên máy này</h3>
                <p className="queue-item-note">
                  <Link to={`/session/${lastCommittedUnit.id}`} className="text-link">
                    {lastCommittedUnit.title}
                  </Link>{' '}
                  — đạt bậc {lastCommitted[1].committedLevel} (demo).
                </p>
              </div>
            ) : null}

            <Link className="text-link queue-map-link" to="/roadmap">
              Mở bản đồ năng lực →
            </Link>
          </aside>
        </div>
      </section>
    </>
  )
}
