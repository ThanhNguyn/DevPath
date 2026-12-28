import { useEffect, useRef, useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import { ApiError, type UnitDetail } from '../api/client'
import { BlockerDialog } from '../components/BlockerDialog'
import { Button } from '../components/Button'
import { DemoChip } from '../components/DemoChip'
import { EmptyState } from '../components/EmptyState'
import { ErrorState } from '../components/ErrorState'
import { EvidenceRuler } from '../components/EvidenceRuler'
import { LoadingState } from '../components/LoadingState'
import { DEMO_SESSION_UNIT_ID, LEARN_BRIEF, MAX_PROVE_ATTEMPTS, PROBE, PROVE, evaluateProveCode } from '../demo/session'
import {
  SESSION_STEPS,
  useDemo,
  type SessionDraft,
  type SessionStep,
} from '../demo/context'
import { DEMO_TODAY, DEMO_UNIT_HISTORY } from '../demo/data'
import { useUnit } from '../features/units/queries'
import { formatDate, formatDateTime, levelName } from '../lib/status'

export function SessionPage() {
  const { unitId } = useParams<{ unitId: string }>()
  const unitQuery = useUnit(unitId)

  if (unitQuery.isPending) {
    return (
      <section className="band band-paper roadmap-state">
        <div className="shell">
          <LoadingState message="Đang tải unit cho phiên học…" />
        </div>
      </section>
    )
  }

  if (unitQuery.error instanceof ApiError && unitQuery.error.status === 404) {
    return (
      <section className="band band-paper roadmap-state">
        <div className="shell">
          <EmptyState
            title="Không tìm thấy unit"
            description={`Unit “${unitId}” không có trong catalog nên không mở được Session.`}
            label="Lỗi 404 từ backend"
            titleAs="h1"
            actions={
              <Link className="btn btn-primary" to="/">
                Về Today
              </Link>
            }
          />
        </div>
      </section>
    )
  }

  if (unitQuery.isError || !unitQuery.data) {
    return (
      <section className="band band-paper roadmap-state">
        <div className="shell">
          <ErrorState
            title="Không tải được unit cho Session"
            description="Backend chưa chạy hoặc không phản hồi. Kiểm tra backend rồi bấm Thử lại."
            onRetry={() => void unitQuery.refetch()}
          />
        </div>
      </section>
    )
  }

  if (unitQuery.data.id !== DEMO_SESSION_UNIT_ID) {
    return (
      <>
        <section className="band band-ink session-head">
          <div className="shell">
            <p className="kicker kicker-on-dark kicker-row">
              <span>
                <Link
                  to={`/roadmap/units/${unitQuery.data.id}`}
                  className="breadcrumb-link breadcrumb-on-dark"
                >
                  ← {unitQuery.data.title}
                </Link>{' '}
                · Session
              </span>
              <DemoChip />
            </p>
            <h1 className="page-title page-title-on-dark">Session · {unitQuery.data.title}</h1>
          </div>
        </section>
        <section className="band band-paper session-body">
          <div className="shell session-shell">
            <EmptyState
              title="Session của unit này chưa có nội dung demo"
              description="Bản demo dựng đủ 4 bước Probe → Learn → Prove → Commit cho unit “Hàm, tham số & phạm vi”. Unit này hiện xem được tiên quyết, bằng chứng và yêu cầu ở trang chi tiết."
              label="Dữ liệu demo"
              actions={
                <>
                  <Link className="btn btn-primary" to={`/session/${DEMO_SESSION_UNIT_ID}`}>
                    Mở Session demo (py-functions)
                  </Link>
                  <Link
                    className="btn btn-secondary"
                    to={`/roadmap/units/${unitQuery.data.id}`}
                  >
                    Xem chi tiết unit
                  </Link>
                </>
              }
            />
          </div>
        </section>
      </>
    )
  }

  return <DemoSession unit={unitQuery.data} />
}

function DemoSession({ unit }: { unit: UnitDetail }) {
  const { getSession, updateSession, addDebt } = useDemo()
  const draft = getSession(unit.id)
  const [proveError, setProveError] = useState<string | null>(null)
  const [blockerOpen, setBlockerOpen] = useState(false)
  const proveInputRef = useRef<HTMLTextAreaElement>(null)

  useEffect(() => {
    document.documentElement.scrollTop = 0
  }, [unit.id, draft.step])

  const probeCorrect = draft.probeChoice === PROBE.correctId
  const probeWrong = draft.probeChecked && draft.probeChoice !== null && !probeCorrect
  const exhausted =
    draft.proveAttempts >= MAX_PROVE_ATTEMPTS && draft.proveOutcome === 'fail'
  const needsChoice = exhausted && draft.blockerHandled === 'none'
  const inDetour = draft.blockerHandled === 'detour' && !draft.detourDone
  const provenPass = draft.proveOutcome === 'pass'
  const proveLocked =
    provenPass || inDetour || needsChoice || draft.blockerHandled === 'debt'

  function goToStep(step: SessionStep) {
    const targetIndex = SESSION_STEPS.findIndex((item) => item.id === step)
    if (targetIndex <= draft.maxStepIndex) {
      updateSession(unit.id, { step })
    }
  }

  function advanceTo(step: SessionStep, extra: Partial<SessionDraft> = {}) {
    const targetIndex = SESSION_STEPS.findIndex((item) => item.id === step)
    updateSession(unit.id, {
      step,
      maxStepIndex: Math.max(draft.maxStepIndex, targetIndex),
      ...extra,
    })
  }

  function commitSession(level: number) {
    const targetIndex = SESSION_STEPS.findIndex((item) => item.id === 'commit')
    updateSession(unit.id, {
      step: 'commit',
      maxStepIndex: Math.max(draft.maxStepIndex, targetIndex),
      committed: true,
      committedLevel: level,
      committedAt: new Date().toISOString(),
    })
  }

  function handleProveSubmit() {
    if (!draft.proveCode.trim()) {
      setProveError('Bạn chưa viết bài làm. Viết một hàm trước khi nộp.')
      proveInputRef.current?.focus()
      return
    }
    setProveError(null)
    const criteria = evaluateProveCode(draft.proveCode)
    const passed = criteria.every((item) => item.passed)
    const attempts = draft.proveAttempts + 1
    updateSession(unit.id, {
      proveAttempts: attempts,
      proveOutcome: passed ? 'pass' : 'fail',
      criteria,
    })
    if (!passed && attempts >= MAX_PROVE_ATTEMPTS) setBlockerOpen(true)
  }

  function handleDetourChoice() {
    setBlockerOpen(false)
    updateSession(unit.id, { blockerHandled: 'detour', detourDone: false })
  }

  function handleDetourDone() {
    setProveError(null)
    updateSession(unit.id, {
      detourDone: true,
      proveAttempts: 0,
      proveOutcome: 'idle',
      criteria: [],
    })
  }

  function handleDebtChoice() {
    addDebt({
      id: 'debt-session-py-functions',
      unitId: unit.id,
      title: 'Tham số mặc định & phạm vi',
      note: 'Ghi từ Prove sau 2 lần thử — không chặn.',
      blocker: false,
    })
    setBlockerOpen(false)
    updateSession(unit.id, { blockerHandled: 'debt' })
    commitSession(1)
  }

  const savedLabel = draft.savedAt
    ? `Nháp đã lưu trên máy này lúc ${formatDateTime(draft.savedAt)}`
    : 'Nháp tự lưu trên máy này khi bạn thao tác'

  return (
    <>
      <section className="band band-ink session-head">
        <div className="shell">
          <p className="kicker kicker-on-dark kicker-row">
            <span>
              <Link to={`/roadmap/units/${unit.id}`} className="breadcrumb-link breadcrumb-on-dark">
                ← {unit.title}
              </Link>{' '}
              · Session
            </span>
            <DemoChip />
          </p>
          <h1 className="page-title page-title-on-dark">Session · {unit.title}</h1>
          <nav className="session-steps-wrap" aria-label="Các bước của phiên học">
            <ol className="session-steps">
              {SESSION_STEPS.map((step, index) => {
                const active = draft.step === step.id
                const unlocked = index <= draft.maxStepIndex
                const visited = unlocked && !active
                return (
                  <li key={step.id} className="session-step-item">
                    <button
                      type="button"
                      className={[
                        'session-step',
                        active ? 'is-active' : '',
                        visited ? 'is-visited' : '',
                      ]
                        .filter(Boolean)
                        .join(' ')}
                      disabled={!unlocked}
                      aria-current={active ? 'step' : undefined}
                      onClick={() => goToStep(step.id)}
                    >
                      <span className="session-step-index" aria-hidden="true">
                        {step.index}
                      </span>
                      <span className="session-step-label">
                        {active ? <span className="hl">{step.label}</span> : step.label}
                      </span>
                      <span className="sr-only">
                        {active ? ' — bước hiện tại' : visited ? ' — đã mở' : ' — chưa mở'}
                      </span>
                    </button>
                  </li>
                )
              })}
            </ol>
          </nav>
          <p className="session-save">{savedLabel}</p>
        </div>
      </section>

      <section className="band band-paper session-body" aria-label="Nội dung phiên học">
        <div className="shell session-shell">
          {draft.step === 'probe' ? (
            <div className="step-panel">
              <p className="kicker">01 · Probe · không tính điểm</p>
              <h2 className="step-title">Kiểm tra nhanh trước khi học</h2>
              <p className="step-lead">
                Trả lời theo trí nhớ hiện có. Sai không bị trừ — kết quả chỉ dùng để chọn điểm
                cần chú ý ở bước Learn.
              </p>
              <p className="warmup-prompt">{PROBE.prompt}</p>
              <pre className="code-block" tabIndex={0}>
                <code>{PROBE.code}</code>
              </pre>
              <fieldset className="choice-set" disabled={draft.probeChecked}>
                <legend className="sr-only">Chọn kết quả đúng</legend>
                {PROBE.options.map((option) => (
                  <label
                    key={option.id}
                    className={
                      draft.probeChoice === option.id ? 'choice-row is-selected' : 'choice-row'
                    }
                  >
                    <input
                      type="radio"
                      name="probe-option"
                      value={option.id}
                      checked={draft.probeChoice === option.id}
                      onChange={() => updateSession(unit.id, { probeChoice: option.id })}
                    />
                    <span className="choice-key" aria-hidden="true">
                      {option.id.toUpperCase()}
                    </span>
                    <span className="choice-label">{option.label}</span>
                  </label>
                ))}
              </fieldset>

              {draft.probeChecked ? (
                <div
                  className={probeCorrect ? 'feedback is-correct' : 'feedback is-wrong'}
                  role="status"
                >
                  <p className="feedback-title">
                    {probeCorrect
                      ? 'Đúng. Bạn đã nắm được bẫy tham số mặc định.'
                      : 'Chưa đúng. Đây là điểm cần chú ý khi học.'}
                  </p>
                  <p>{probeCorrect ? PROBE.correctExplanation : PROBE.wrongExplanation}</p>
                  {!probeCorrect ? <p className="feedback-focus">{PROBE.wrongFocus}</p> : null}
                </div>
              ) : null}

              <div className="action-row">
                {!draft.probeChecked ? (
                  <>
                    <Button
                      disabled={!draft.probeChoice}
                      onClick={() => updateSession(unit.id, { probeChecked: true })}
                    >
                      Kiểm tra
                    </Button>
                    <Button variant="secondary" onClick={() => advanceTo('learn')}>
                      Bỏ qua Probe
                    </Button>
                  </>
                ) : (
                  <>
                    <Button onClick={() => advanceTo('learn', { probeChecked: true })}>
                      Sang Learn
                    </Button>
                    {!probeCorrect ? (
                      <Button
                        variant="secondary"
                        onClick={() => updateSession(unit.id, { probeChecked: false })}
                      >
                        Chọn lại
                      </Button>
                    ) : null}
                  </>
                )}
              </div>
            </div>
          ) : null}

          {draft.step === 'learn' ? (
            <div className="step-panel">
              <p className="kicker">02 · Learn</p>
              <h2 className="step-title">{LEARN_BRIEF.title}</h2>
              <p className="step-lead">{LEARN_BRIEF.lead}</p>

              {probeWrong ? (
                <div className="notice">
                  <p className="notice-title">Điểm cần chú ý từ Probe</p>
                  <p>{PROBE.wrongFocus}</p>
                </div>
              ) : null}

              <div className="learn-blocks">
                {LEARN_BRIEF.sections.map((section) => (
                  <article key={section.title} className="learn-block">
                    <h3 className="learn-title">{section.title}</h3>
                    <p className="body-text">{section.body}</p>
                    <pre className="code-block" tabIndex={0}>
                      <code>{section.code}</code>
                    </pre>
                  </article>
                ))}
              </div>

              <div className="learn-sources">
                <h3 className="subhead">Nguồn cần đọc</h3>
                <ul className="source-list">
                  {LEARN_BRIEF.sources.map((source) => (
                    <li key={source.url} className="source-row">
                      <a
                        href={source.url}
                        target="_blank"
                        rel="noreferrer"
                        className="text-link"
                      >
                        {source.label}
                        <span className="sr-only"> (mở tab mới)</span>
                      </a>
                      <p className="source-focus">{source.focus}</p>
                    </li>
                  ))}
                </ul>
              </div>

              <div className="field">
                <label htmlFor="session-notes" className="field-label">
                  Ghi chú của bạn
                </label>
                <textarea
                  id="session-notes"
                  className="textarea"
                  rows={6}
                  value={draft.notes}
                  onChange={(event) => updateSession(unit.id, { notes: event.target.value })}
                  aria-describedby="notes-help"
                />
                <p id="notes-help" className="field-help">
                  Tự lưu nháp trên máy này khi bạn gõ. {draft.notes.length} ký tự.
                </p>
              </div>

              <div className="action-row">
                <Button onClick={() => advanceTo('prove', { learnDone: true })}>
                  {draft.learnDone ? 'Sang Prove' : 'Đã học xong'}
                </Button>
                <Button variant="secondary" onClick={() => advanceTo('probe')}>
                  Quay lại Probe
                </Button>
              </div>
            </div>
          ) : null}

          {draft.step === 'prove' ? (
            <div className="step-panel">
              <p className="kicker">03 · Prove · tối đa {MAX_PROVE_ATTEMPTS} lần thử</p>
              <h2 className="step-title">{PROVE.title}</h2>
              <p className="step-lead">{PROVE.brief}</p>

              {inDetour ? (
                <div className="detour-panel">
                  <p className="kicker">Học bổ sung · 1 micro-task</p>
                  <h3 className="learn-title">Viết lại hàm bằng vòng for</h3>
                  <p className="body-text">
                    Đọc lại mục 01 ở Learn, rồi viết lại <code>format_items</code> dùng vòng for
                    và một biến tạm thay vì <code>join</code>. Mục tiêu là hiểu vì sao cần tham
                    số mặc định <code>prefix=&quot;&quot;</code> và cách ghép chuỗi từng bước.
                  </p>
                  <div className="action-row">
                    <Button onClick={handleDetourDone}>Đã xong micro-task</Button>
                    <Button variant="secondary" onClick={() => goToStep('learn')}>
                      Mở lại Learn
                    </Button>
                  </div>
                </div>
              ) : (
                <>
                  {draft.blockerHandled === 'detour' && draft.detourDone ? (
                    <div className="notice" role="status">
                      <p className="notice-title">Đã học bổ sung 1 micro-task.</p>
                      <p>
                        Bạn có lại {MAX_PROVE_ATTEMPTS} lần thử. Sửa bài theo tiêu chí chưa đạt
                        rồi nộp lại.
                      </p>
                    </div>
                  ) : null}

                  <div className="field">
                    <label htmlFor="prove-code" className="field-label">
                      Bài làm Python
                    </label>
                    <textarea
                      id="prove-code"
                      ref={proveInputRef}
                      className="textarea code-textarea"
                      rows={10}
                      spellCheck={false}
                      value={draft.proveCode}
                      disabled={proveLocked}
                      onChange={(event) => updateSession(unit.id, { proveCode: event.target.value })}
                      aria-invalid={proveError ? true : undefined}
                      aria-describedby={proveError ? 'prove-help prove-error' : 'prove-help'}
                    />
                    <p id="prove-help" className="field-help">
                      Chấm demo: kiểm tra sự hiện diện của các thành phần trọng tâm, không chạy
                      code Python thật. Không bắt lỗi cú pháp vụn.
                    </p>
                    {proveError ? (
                      <p id="prove-error" className="field-error" role="alert">
                        {proveError}
                      </p>
                    ) : null}
                  </div>

                  {draft.criteria.length > 0 ? (
                    <div className="criteria-results" aria-live="polite">
                      <h3 className="subhead">
                        Kết quả lần thử {draft.proveAttempts}/{MAX_PROVE_ATTEMPTS}
                      </h3>
                      <ul className="criteria-list">
                        {draft.criteria.map((item) => (
                          <li
                            key={item.id}
                            className="criteria-row"
                            data-passed={item.passed ? 'true' : 'false'}
                          >
                            <span className="criteria-mark" aria-hidden="true">
                              {item.passed ? '✓' : '×'}
                            </span>
                            <div>
                              <p className="criteria-name">
                                {item.label}{' '}
                                <span className="criteria-state">
                                  {item.passed ? 'Đạt' : 'Chưa đạt'}
                                </span>
                              </p>
                              <p className="criteria-evidence">{item.evidence}</p>
                            </div>
                          </li>
                        ))}
                      </ul>
                    </div>
                  ) : (
                    <div className="criteria-results">
                      <h3 className="subhead">Tiêu chí chấm</h3>
                      <ul className="criteria-list">
                        {PROVE.criteria.map((item) => (
                          <li key={item.id} className="criteria-row" data-passed="pending">
                            <span className="criteria-mark" aria-hidden="true">
                              ·
                            </span>
                            <div>
                              <p className="criteria-name">{item.label}</p>
                              <p className="criteria-evidence">{item.detail}</p>
                            </div>
                          </li>
                        ))}
                      </ul>
                    </div>
                  )}

                  {provenPass ? (
                    <div className="feedback is-correct" role="status">
                      <p className="feedback-title">Đạt cả 3 tiêu chí.</p>
                      <p>Bạn có thể sang Commit để chốt bậc bằng chứng cho unit này.</p>
                    </div>
                  ) : needsChoice ? (
                    <div className="notice notice-action" role="status">
                      <div>
                        <p className="notice-title">Đã dùng hết {MAX_PROVE_ATTEMPTS} lần thử.</p>
                        <p>Chọn cách đi tiếp để không bị kẹt ở Prove.</p>
                      </div>
                      <Button onClick={() => setBlockerOpen(true)}>
                        Đổi cách: học bổ sung hoặc ghi nợ
                      </Button>
                    </div>
                  ) : draft.proveOutcome === 'fail' ? (
                    <div className="feedback is-wrong" role="status">
                      <p className="feedback-title">
                        Chưa đạt — còn {MAX_PROVE_ATTEMPTS - draft.proveAttempts} lần thử.
                      </p>
                      <p>Sửa theo tiêu chí chưa đạt rồi nộp lại.</p>
                    </div>
                  ) : null}

                  <div className="action-row">
                    {provenPass ? (
                      <Button onClick={() => commitSession(unit.target_level)}>Sang Commit</Button>
                    ) : null}
                    {!proveLocked ? (
                      <>
                        <Button onClick={handleProveSubmit}>
                          {draft.proveAttempts === 0
                            ? 'Nộp bài'
                            : `Nộp lại (lần ${draft.proveAttempts + 1}/${MAX_PROVE_ATTEMPTS})`}
                        </Button>
                        {draft.proveAttempts > 0 ? (
                          <button
                            type="button"
                            className="text-button"
                            onClick={() => setBlockerOpen(true)}
                          >
                            Gặp blocker? Học bổ sung hoặc ghi nợ
                          </button>
                        ) : null}
                      </>
                    ) : null}
                    {draft.blockerHandled === 'debt' && !draft.committed ? (
                      <Button onClick={() => commitSession(1)}>Sang Commit</Button>
                    ) : null}
                  </div>
                </>
              )}
            </div>
          ) : null}

          {draft.step === 'commit' ? (
            <div className="step-panel">
              {draft.committed ? (
                <>
                  <p className="kicker">04 · Commit · phiên đã lưu nháp demo</p>
                  <h2 className="step-title">Phiên học đã hoàn tất</h2>
                  <p className="step-lead">
                    Bậc bằng chứng dưới đây được ghi cho unit “{unit.title}” (demo, lưu trên máy
                    này). Không có dữ liệu nào ghi vào backend.
                  </p>

                  <div className="commit-grid">
                    <div className="commit-block">
                      <h3 className="subhead">Bậc đạt được</h3>
                      <div className="commit-level">
                        <EvidenceRuler
                          level={draft.committedLevel}
                          target={unit.target_level}
                          size="lg"
                          showText
                        />
                        <span className="commit-level-text">
                          Bậc {draft.committedLevel} · {levelName(draft.committedLevel)}
                        </span>
                      </div>
                      <p className="meta-text">Ngày ghi: {formatDate(draft.committedAt)}</p>
                    </div>

                    <div className="commit-block">
                      <h3 className="subhead">Nợ hình thành</h3>
                      {draft.blockerHandled === 'debt' ? (
                        <p className="body-text">
                          “Tham số mặc định &amp; phạm vi” — đã ghi vào nợ ở Today (không chặn).
                          Bạn có thể ôn lại khi mở unit lần sau.
                        </p>
                      ) : (
                        <p className="body-text">Không có nợ mới từ phiên này.</p>
                      )}
                      {draft.blockerHandled === 'detour' && draft.detourDone ? (
                        <p className="meta-text">
                          Đã hoàn thành 1 micro-task học bổ sung vì blocker giữa Prove.
                        </p>
                      ) : null}
                    </div>

                    <div className="commit-block">
                      <h3 className="subhead">Việc kế tiếp</h3>
                      <p className="body-text">
                        <Link to={`/roadmap/units/${DEMO_TODAY.nextUnitId}`} className="text-link">
                          {DEMO_TODAY.nextUnitTitle}
                        </Link>{' '}
                        — unit kế tiếp trong lộ trình Python.
                      </p>
                      <p className="meta-text">
                        Đã có lịch sử thử demo:{' '}
                        {DEMO_UNIT_HISTORY[unit.id]?.length ?? 0} lần ghi nhận.
                      </p>
                    </div>
                  </div>

                  <div className="action-row">
                    <Link className="btn btn-primary" to="/">
                      Về Today
                    </Link>
                    <Link className="btn btn-secondary" to={`/roadmap/units/${unit.id}`}>
                      Xem chi tiết unit
                    </Link>
                  </div>
                </>
              ) : (
                <>
                  <p className="kicker">04 · Commit</p>
                  <h2 className="step-title">Chưa có gì để chốt</h2>
                  <p className="step-lead">
                    Hoàn tất Prove hoặc chọn ghi nợ để đi tiếp trước khi chốt phiên.
                  </p>
                  <div className="action-row">
                    <Button onClick={() => goToStep('prove')}>Quay lại Prove</Button>
                  </div>
                </>
              )}
            </div>
          ) : null}
        </div>
      </section>

      {blockerOpen ? (
        <BlockerDialog
          exhausted={exhausted}
          onDetour={handleDetourChoice}
          onDebt={handleDebtChoice}
          onClose={() => setBlockerOpen(false)}
        />
      ) : null}
    </>
  )
}
