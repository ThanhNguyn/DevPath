import { Link, useParams } from 'react-router-dom'
import { ApiError } from '../api/client'
import { DemoChip } from '../components/DemoChip'
import { DemoLayerToggle } from '../components/DemoLayerToggle'
import { EmptyState } from '../components/EmptyState'
import { ErrorState } from '../components/ErrorState'
import { EvidenceRuler } from '../components/EvidenceRuler'
import { LoadingState } from '../components/LoadingState'
import { StatusChip } from '../components/StatusChip'
import { DEMO_UNIT_HISTORY } from '../demo/data'
import { useDemo } from '../demo/context'
import { applyDemoLayer, withEffectiveProgress } from '../features/units/effective'
import { useUnit, useUnits } from '../features/units/queries'
import { formatUnitIndex } from '../lib/capabilityGraph'
import { formatDate, levelName } from '../lib/status'

export function UnitDetailPage() {
  const { unitId } = useParams<{ unitId: string }>()
  const unitQuery = useUnit(unitId)
  const unitsQuery = useUnits()
  const { state, setDemoLayer } = useDemo()

  const unit = unitQuery.data
    ? withEffectiveProgress(unitQuery.data, state.demoLayer)
    : undefined

  const allUnits = applyDemoLayer(unitsQuery.data ?? [], state.demoLayer)
  const effectiveById = new Map(allUnits.map((item) => [item.id, item]))
  const dependents = unit
    ? allUnits.filter((item) => item.prereq_ids.includes(unit.id))
    : []
  const history = unit ? DEMO_UNIT_HISTORY[unit.id] : undefined
  const isNotFound = unitQuery.error instanceof ApiError && unitQuery.error.status === 404

  if (unitQuery.isPending) {
    return (
      <section className="band band-paper roadmap-state">
        <div className="shell">
          <LoadingState message="Đang tải chi tiết unit từ backend…" />
        </div>
      </section>
    )
  }

  if (isNotFound) {
    return (
      <section className="band band-paper roadmap-state">
        <div className="shell">
          <EmptyState
            title="Không tìm thấy unit"
            description={`Unit “${unitId}” không có trong catalog. Chọn một unit trên bản đồ năng lực.`}
            label="Lỗi 404 từ backend"
            titleAs="h1"
            actions={
              <Link className="btn btn-primary" to="/roadmap">
                Về Roadmap
              </Link>
            }
          />
        </div>
      </section>
    )
  }

  if (unitQuery.isError || !unit) {
    return (
      <section className="band band-paper roadmap-state">
        <div className="shell">
          <ErrorState
            title="Không tải được chi tiết unit"
            description="Backend chưa chạy hoặc không phản hồi. Kiểm tra backend rồi bấm Thử lại."
            onRetry={() => void unitQuery.refetch()}
          />
        </div>
      </section>
    )
  }

  const demoObserved = state.demoLayer && unit.effectiveObservedAt

  return (
    <>
      <section className="band band-paper unit-head">
        <div className="shell">
          <div className="unit-head-grid">
            <div>
              <p className="kicker kicker-row">
                <span>
                  <Link to="/roadmap" className="breadcrumb-link">
                    ← Roadmap
                  </Link>{' '}
                  · Unit {formatUnitIndex(unit.order_hint)}
                  {unitsQuery.data ? `/${unitsQuery.data.length}` : ''} · {unit.module}
                </span>
                {state.demoLayer ? (
                  <DemoChip />
                ) : (
                  <span className="demo-chip is-real">Dữ liệu backend thật</span>
                )}
              </p>
              <h1 className="page-title">{unit.title}</h1>
              <p className="page-description">{unit.summary}</p>
              <dl className="fact-row">
                <div>
                  <dt>Mã unit</dt>
                  <dd className="mono-value">{unit.id}</dd>
                </div>
                <div>
                  <dt>Lĩnh vực</dt>
                  <dd>{unit.domain}</dd>
                </div>
                <div>
                  <dt>Trạng thái</dt>
                  <dd>
                    <StatusChip status={unit.effectiveStatus} />
                  </dd>
                </div>
                <div>
                  <dt>Bậc đích</dt>
                  <dd>
                    Bậc {unit.target_level} · {levelName(unit.target_level)}
                  </dd>
                </div>
              </dl>
            </div>
            <div className="unit-head-actions">
              <DemoLayerToggle checked={state.demoLayer} onChange={setDemoLayer} />
            </div>
          </div>
        </div>
      </section>

      <section className="band band-ink" aria-labelledby="unit-evidence-title">
        <div className="shell unit-evidence-grid">
          <div>
            <p className="kicker kicker-on-dark">Bằng chứng quan sát được</p>
            <h2 id="unit-evidence-title" className="band-title">
              Bằng chứng &amp; <span className="hl">bậc đích</span>
            </h2>
            <p className="band-lead">
              {unit.effectiveLevel === 0
                ? 'Unit này chưa có bằng chứng nào được ghi. Vào Session để bắt đầu từ Probe.'
                : `Đã có bằng chứng bậc ${unit.effectiveLevel} (${levelName(unit.effectiveLevel)}).${
                    unit.effectiveLevel < unit.target_level
                      ? ` Còn thiếu bậc ${unit.target_level} (${levelName(unit.target_level)}) để chạm bậc đích.`
                      : ' Đã chạm bậc đích của unit.'
                  }`}
            </p>
            <div className="evidence-big">
              <EvidenceRuler
                level={unit.effectiveLevel}
                target={unit.target_level}
                tone="dark"
                size="lg"
                showText
              />
            </div>
            <dl className="fact-list fact-list-dark">
              <div>
                <dt>Quan sát gần nhất</dt>
                <dd>
                  {unit.effectiveObservedAt ? formatDate(unit.effectiveObservedAt) : 'Chưa quan sát'}
                  {demoObserved ? ' · từ lớp minh hoạ demo' : ''}
                </dd>
              </div>
              <div>
                <dt>Bậc đích</dt>
                <dd>
                  Bậc {unit.target_level} · {levelName(unit.target_level)}
                </dd>
              </div>
              <div>
                <dt>Nguồn dữ liệu</dt>
                <dd>
                  {state.demoLayer
                    ? 'Catalog thật từ /api/units/… + lớp minh hoạ demo'
                    : 'Catalog thật từ /api/units/… (backend hiện tại)'}
                </dd>
              </div>
            </dl>
          </div>
          <div className="evidence-side">
            <h3 className="subhead-on-dark">Lịch sử thử</h3>
            {state.demoLayer && history && history.length > 0 ? (
              <ol className="attempt-list">
                {history.map((attempt) => (
                  <li key={`${attempt.label}-${attempt.date}`} className="attempt-row">
                    <span className="attempt-label">{attempt.label}</span>
                    <span className="attempt-date mono-value">{formatDate(attempt.date)}</span>
                    <span className="attempt-outcome" data-outcome={attempt.outcome}>
                      {attempt.outcome === 'pass'
                        ? 'Đạt'
                        : attempt.outcome === 'fail'
                          ? 'Chưa đạt'
                          : 'Ghi nhận'}
                    </span>
                    <p className="attempt-note">{attempt.note}</p>
                  </li>
                ))}
              </ol>
            ) : (
              <p className="band-muted">
                {state.demoLayer
                  ? 'Chưa có lần thử nào cho unit này trong dữ liệu demo.'
                  : 'Backend chưa có API lịch sử thử; đang hiện đúng trạng thái thật từ /api/units.'}
              </p>
            )}
          </div>
        </div>
      </section>

      <section className="band band-paper unit-body">
        <div className="shell unit-body-grid">
          <div>
            <p className="kicker">Quan hệ tiên quyết thật từ catalog</p>
            <h2 className="section-title">Tiên quyết</h2>
            {unit.prereqs.length === 0 ? (
              <p className="body-text">Unit này không có tiên quyết — có thể bắt đầu ngay.</p>
            ) : (
              <ul className="relation-list">
                {unit.prereqs.map((prereq) => {
                  const info = effectiveById.get(prereq.id)
                  return (
                    <li key={prereq.id} className="relation-row">
                      <span className="relation-arrow" aria-hidden="true">
                        →
                      </span>
                      <div className="relation-main">
                        <Link to={`/roadmap/units/${prereq.id}`} className="unit-text-link">
                          {prereq.title}
                        </Link>
                        <span className="mono-value relation-id">{prereq.id}</span>
                      </div>
                      <div className="relation-meta">
                        {info ? <StatusChip status={info.effectiveStatus} /> : null}
                        <span className="meta-text">
                          Đích bậc {prereq.target_level} · {levelName(prereq.target_level)}
                        </span>
                      </div>
                    </li>
                  )
                })}
              </ul>
            )}

            <div className="unit-cta">
              <Link className="btn btn-primary" to={`/session/${unit.id}`}>
                Vào Session
              </Link>
              <Link className="btn btn-secondary" to="/roadmap">
                Quay lại Roadmap
              </Link>
            </div>
          </div>

          <div>
            <p className="kicker">Mở đường cho</p>
            <h2 className="section-title">Unit phụ thuộc trực tiếp</h2>
            {dependents.length === 0 ? (
              <p className="body-text">
                Chưa có unit nào phụ thuộc trực tiếp unit này trong cửa sổ hiện tại.
              </p>
            ) : (
              <ul className="relation-list">
                {dependents.map((dependent) => (
                  <li key={dependent.id} className="relation-row">
                    <span className="relation-arrow" aria-hidden="true">
                      →
                    </span>
                    <div className="relation-main">
                      <Link
                        to={`/roadmap/units/${dependent.id}`}
                        className="unit-text-link"
                      >
                        {dependent.title}
                      </Link>
                      <span className="mono-value relation-id">{dependent.id}</span>
                    </div>
                    <div className="relation-meta">
                      <StatusChip status={dependent.effectiveStatus} />
                    </div>
                  </li>
                ))}
              </ul>
            )}
          </div>
        </div>
      </section>
    </>
  )
}
