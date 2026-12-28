import { useEffect, useMemo, useRef, useState } from 'react'
import { Link, useLocation } from 'react-router-dom'
import { Button } from '../components/Button'
import { CapabilityMap } from '../components/CapabilityMap'
import { DemoChip } from '../components/DemoChip'
import { DemoLayerToggle } from '../components/DemoLayerToggle'
import { EmptyState } from '../components/EmptyState'
import { ErrorState } from '../components/ErrorState'
import { EvidenceLattice } from '../components/EvidenceLattice'
import { EvidenceRuler } from '../components/EvidenceRuler'
import { LoadingState } from '../components/LoadingState'
import { PageHeader } from '../components/PageHeader'
import { StatusChip } from '../components/StatusChip'
import { DEMO_DIFF, DEMO_PROPOSAL } from '../demo/data'
import { useDemo } from '../demo/context'
import { applyDemoLayer } from '../features/units/effective'
import { useUnits } from '../features/units/queries'
import { buildCapabilityGraph, formatUnitIndex } from '../lib/capabilityGraph'
import { LEARNING_STATUSES, STATUS_LABELS, STATUS_SHORT } from '../lib/status'

export function RoadmapPage() {
  const unitsQuery = useUnits()
  const location = useLocation()
  const proposalRef = useRef<HTMLElement | null>(null)
  const { state, setDemoLayer, setProposal } = useDemo()
  const [activeNode, setActiveNode] = useState<string | null>(null)

  const units = useMemo(
    () => applyDemoLayer(unitsQuery.data ?? [], state.demoLayer),
    [unitsQuery.data, state.demoLayer],
  )
  const graph = useMemo(() => buildCapabilityGraph(units), [units])
  const counts = useMemo(() => {
    const map = new Map<string, number>()
    for (const unit of units) {
      map.set(unit.effectiveStatus, (map.get(unit.effectiveStatus) ?? 0) + 1)
    }
    return LEARNING_STATUSES.map((status) => ({
      status,
      count: map.get(status) ?? 0,
    })).filter((item) => item.count > 0)
  }, [units])

  useEffect(() => {
    if (location.hash !== '#de-xuat' || !unitsQuery.isSuccess) return
    const node = proposalRef.current
    if (!node) return
    const reduce =
      typeof window.matchMedia === 'function' &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches
    node.scrollIntoView?.({ behavior: reduce ? 'auto' : 'smooth', block: 'start' })
  }, [location.hash, unitsQuery.isSuccess])

  return (
    <>
      <section className="band band-paper roadmap-head">
        <div className="shell">
          <PageHeader
            kicker={
              <span className="kicker-row">
                Roadmap · python-foundations · {units.length || '—'} unit
                {state.demoLayer ? <DemoChip /> : (
                  <span className="demo-chip is-real">Dữ liệu backend thật</span>
                )}
              </span>
            }
            title={
              <>
                Bản đồ <span className="hl">năng lực</span>
              </>
            }
            description="Mỗi node là một unit thật trong catalog Python, mũi tên là tiên quyết lấy từ prereq_ids. Trạng thái đổi theo lớp dữ liệu bạn chọn."
            actions={<DemoLayerToggle checked={state.demoLayer} onChange={setDemoLayer} />}
          />
        </div>
      </section>

      {unitsQuery.isPending ? (
        <section className="band band-paper roadmap-state">
          <div className="shell">
            <LoadingState message="Đang tải catalog unit từ backend…" />
          </div>
        </section>
      ) : unitsQuery.isError ? (
        <section className="band band-paper roadmap-state">
          <div className="shell">
            <ErrorState
              title="Không tải được catalog unit"
              description="Backend chưa chạy hoặc không phản hồi. Kiểm tra backend rồi bấm Thử lại."
              onRetry={() => void unitsQuery.refetch()}
            />
          </div>
        </section>
      ) : units.length === 0 ? (
        <section className="band band-paper roadmap-state">
          <div className="shell">
            <EmptyState
              title="Catalog chưa có unit nào"
              description="Backend trả về danh sách rỗng. Chạy seed catalog rồi thử lại."
              label="Dữ liệu backend thật"
              actions={<Button onClick={() => void unitsQuery.refetch()}>Thử lại</Button>}
            />
          </div>
        </section>
      ) : (
        <>
          <section className="band band-field" aria-labelledby="capability-map-title">
            <div className="shell">
              <div className="map-head">
                <div>
                  <p className="kicker kicker-on-dark">
                    Bản đồ tiên quyết · {units.length} node · {graph.edgeCount} cạnh
                  </p>
                  <h2 id="capability-map-title" className="band-title">
                    Python Foundations
                  </h2>
                </div>
                <ul className="map-legend" aria-label="Chú giải bản đồ">
                  {LEARNING_STATUSES.map((status) => (
                    <li key={status}>
                      <span className="legend-mark" data-state={status} aria-hidden="true" />
                      {STATUS_LABELS[status]}
                    </li>
                  ))}
                </ul>
              </div>

              <CapabilityMap
                units={units}
                activeId={activeNode}
                onActiveChange={setActiveNode}
              />

              <div className="map-foot">
                <p className="map-help">
                  Rê chuột hoặc Tab vào một node để làm sáng các cạnh tiên quyết nối với nó.
                  Chọn node để mở chi tiết unit.
                </p>
                {activeNode ? (
                  <p className="map-active" role="status">
                    Đang xem:{' '}
                    {units.find((unit) => unit.id === activeNode)?.title ?? activeNode}
                    {' '}
                    ({STATUS_SHORT[units.find((unit) => unit.id === activeNode)?.effectiveStatus ?? 'not_started']})
                  </p>
                ) : null}
              </div>
            </div>
          </section>

          <section className="band band-paper roadmap-section" id="cua-so" aria-labelledby="window-title">
            <div className="shell">
              <div className="section-head">
                <div>
                  <p className="kicker">Cửa sổ hoạt động · module python-foundations</p>
                  <h2 id="window-title" className="section-title">
                    {units.length} unit theo thứ tự roadmap
                  </h2>
                </div>
                <p className="count-line">
                  {counts
                    .map(({ status, count }) => `${count} ${STATUS_LABELS[status].toLowerCase()}`)
                    .join(' · ')}
                </p>
              </div>

              <ol className="unit-ledger">
                {units.map((unit) => (
                  <li
                    key={unit.id}
                    className="ledger-row"
                    data-status={unit.effectiveStatus}
                  >
                    <span className="mono-index" aria-hidden="true">
                      {formatUnitIndex(unit.order_hint)}
                    </span>
                    <div className="ledger-main">
                      <Link to={`/roadmap/units/${unit.id}`} className="unit-link">
                        {unit.title}
                      </Link>
                      <p className="ledger-summary">{unit.summary}</p>
                    </div>
                    <div className="ledger-status">
                      <StatusChip status={unit.effectiveStatus} />
                      <EvidenceRuler
                        level={unit.effectiveLevel}
                        target={unit.target_level}
                        size="sm"
                        showText
                      />
                    </div>
                    <span className="ledger-target">Đích bậc {unit.target_level}</span>
                  </li>
                ))}
              </ol>
            </div>
          </section>

          <section className="band band-paper roadmap-section" aria-labelledby="lattice-title">
            <div className="shell">
              <div className="section-head">
                <div>
                  <p className="kicker">Bản đồ bằng chứng · unit × 3 bậc</p>
                  <h2 id="lattice-title" className="section-title">
                    Lưới bằng chứng
                  </h2>
                </div>
                <p className="count-line">
                  Ô đặc = đã đạt bậc; ô rỗng = chưa đạt. “Đích” là bậc tối thiểu của unit.
                </p>
              </div>
              <EvidenceLattice units={units} />
            </div>
          </section>

          <section
            className="band band-paper-deep roadmap-lower"
            id="de-xuat"
            aria-labelledby="proposal-title"
            ref={proposalRef}
          >
            <div className="shell roadmap-lower-grid">
              <div className="proposal-block">
                <div className="section-head section-head-compact">
                  <h2 id="proposal-title" className="section-title">
                    Đề xuất mới
                  </h2>
                  <DemoChip />
                </div>
                <p className="kicker">
                  {DEMO_PROPOSAL.id} · sau unit 01 · {DEMO_PROPOSAL.moduleLabel}
                </p>
                <h3 className="proposal-title">{DEMO_PROPOSAL.title}</h3>
                <dl className="proposal-facts">
                  <div>
                    <dt>Lý do</dt>
                    <dd>{DEMO_PROPOSAL.reason}</dd>
                  </div>
                  <div>
                    <dt>Ảnh hưởng</dt>
                    <dd>{DEMO_PROPOSAL.impact}</dd>
                  </div>
                </dl>
                {state.proposal === 'pending' ? (
                  <div className="action-row">
                    <Button onClick={() => setProposal('accepted')}>Duyệt</Button>
                    <Button variant="secondary" onClick={() => setProposal('rejected')}>
                      Từ chối
                    </Button>
                  </div>
                ) : (
                  <div className="notice notice-inline" role="status">
                    <p>
                      {state.proposal === 'accepted'
                        ? 'Đã duyệt đề xuất (demo, chỉ lưu trên máy này).'
                        : 'Đã từ chối đề xuất (demo, chỉ lưu trên máy này).'}
                    </p>
                    <button
                      type="button"
                      className="text-button"
                      onClick={() => setProposal('pending')}
                    >
                      Hoàn tác quyết định
                    </button>
                  </div>
                )}
              </div>

              <div className="diff-block">
                <div className="section-head section-head-compact">
                  <h2 className="section-title">Diff tái lập</h2>
                  <DemoChip />
                </div>
                <ol className="diff-list">
                  {DEMO_DIFF.map((item) => (
                    <li key={`${item.kind}-${item.unitId}`} className="diff-row">
                      <span className="diff-kind" data-kind={item.kind}>
                        {item.kind === 'add' ? 'Thêm' : item.kind === 'reorder' ? 'Đổi thứ tự' : 'Bỏ'}
                      </span>
                      <div>
                        <Link to={`/roadmap/units/${item.unitId}`} className="unit-text-link">
                          {item.label}
                        </Link>
                        <p className="diff-reason">{item.reason}</p>
                      </div>
                    </li>
                  ))}
                </ol>
                <p className="meta-text">
                  Diff demo: thao tác Duyệt / Từ chối chỉ lưu trên máy này, không ghi vào backend.
                </p>
              </div>
            </div>
          </section>
        </>
      )}
    </>
  )
}
