import { Link } from 'react-router-dom'
import type { EffectiveUnit } from '../features/units/effective'
import { formatUnitIndex } from '../lib/capabilityGraph'
import { clampLevel, LEVEL_NAMES, levelName } from '../lib/status'
import { StatusChip } from './StatusChip'

type EvidenceLatticeProps = {
  units: EffectiveUnit[]
}

const LEVEL_COLUMNS = [1, 2, 3] as const

export function EvidenceLattice({ units }: EvidenceLatticeProps) {
  return (
    <div className="lattice-scroll">
      <table className="lattice">
        <caption className="sr-only">
          Lưới bằng chứng: mỗi unit theo 3 bậc Giải thích, Tái tạo, Chẩn đoán và bậc đích.
        </caption>
        <thead>
          <tr>
            <th scope="col">Unit</th>
            <th scope="col">Trạng thái</th>
            {LEVEL_COLUMNS.map((level) => (
              <th scope="col" key={level} className="lattice-level-head">
                <span className="lattice-level-index">{`0${level}`}</span>
                {LEVEL_NAMES[level]}
              </th>
            ))}
            <th scope="col" className="lattice-target-head">
              Đích
            </th>
          </tr>
        </thead>
        <tbody>
          {units.map((unit) => {
            const level = clampLevel(unit.effectiveLevel)
            const target = clampLevel(unit.target_level)
            return (
              <tr key={unit.id} data-status={unit.effectiveStatus}>
                <th scope="row" className="lattice-unit-cell">
                  <span className="mono-index" aria-hidden="true">
                    {formatUnitIndex(unit.order_hint)}
                  </span>
                  <Link to={`/roadmap/units/${unit.id}`} className="unit-text-link">
                    {unit.title}
                  </Link>
                </th>
                <td>
                  <StatusChip status={unit.effectiveStatus} />
                </td>
                {LEVEL_COLUMNS.map((step) => {
                  const on = level >= step
                  return (
                    <td key={step} className="lattice-pip-cell">
                      <span className={on ? 'pip is-on' : 'pip'} aria-hidden="true" />
                      <span className="sr-only">
                        {levelName(step)}: {on ? 'đạt' : 'chưa đạt'}
                      </span>
                    </td>
                  )
                })}
                <td className="lattice-target-cell">
                  <span className="mono-value">{`Bậc ${target}`}</span>
                  <span className="sr-only">{levelName(target)}</span>
                </td>
              </tr>
            )
          })}
        </tbody>
      </table>
    </div>
  )
}
