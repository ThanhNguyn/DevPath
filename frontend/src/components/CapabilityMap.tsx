import { useMemo, type CSSProperties } from 'react'
import { Link } from 'react-router-dom'
import type { EffectiveUnit } from '../features/units/effective'
import {
  buildCapabilityGraph,
  formatUnitIndex,
  pct,
} from '../lib/capabilityGraph'
import {
  clampLevel,
  STATUS_LABELS,
  STATUS_SHORT,
  levelName,
} from '../lib/status'

type CapabilityMapProps = {
  units: EffectiveUnit[]
  activeId: string | null
  onActiveChange: (unitId: string | null) => void
}

export function CapabilityMap({ units, activeId, onActiveChange }: CapabilityMapProps) {
  const graph = useMemo(() => buildCapabilityGraph(units), [units])

  return (
    <div
      className="map-frame"
      style={{ aspectRatio: `${graph.width} / ${graph.height}` }}
    >
      <svg
        className={activeId ? 'map-edges has-active' : 'map-edges'}
        viewBox={`0 0 ${graph.width} ${graph.height}`}
        aria-hidden="true"
        focusable="false"
      >
        <defs>
          <pattern id="map-grid" width="26" height="26" patternUnits="userSpaceOnUse">
            <path d="M 26 0 L 0 0 0 26" fill="none" className="map-grid-line" />
          </pattern>
          <marker
            id="map-arrow"
            viewBox="0 0 10 10"
            refX="8"
            refY="5"
            markerWidth="7"
            markerHeight="7"
            orient="auto"
          >
            <path d="M 0 0 L 10 5 L 0 10 z" className="map-arrow-head" />
          </marker>
          <marker
            id="map-arrow-lit"
            viewBox="0 0 10 10"
            refX="8"
            refY="5"
            markerWidth="7"
            markerHeight="7"
            orient="auto"
          >
            <path d="M 0 0 L 10 5 L 0 10 z" className="map-arrow-head is-lit" />
          </marker>
        </defs>
        <rect
          x="0"
          y="0"
          width={graph.width}
          height={graph.height}
          fill="url(#map-grid)"
          className="map-grid-fill"
        />
        <g>
          {graph.edges.map((edge) => {
            const lit =
              activeId !== null && (edge.from === activeId || edge.to === activeId)
            return (
              <path
                key={`${edge.from}->${edge.to}`}
                d={edge.path}
                pathLength={1}
                className={lit ? 'map-edge is-lit' : 'map-edge'}
                markerEnd={lit ? 'url(#map-arrow-lit)' : 'url(#map-arrow)'}
              />
            )
          })}
        </g>
      </svg>

      {graph.nodes.map(({ unit, index, x, y }) => {
        const level = clampLevel(unit.effectiveLevel)
        const target = clampLevel(unit.target_level)
        const style = {
          '--x': pct(x, graph.width),
          '--y': pct(y, graph.height),
          '--w': pct(graph.nodeWidth, graph.width),
          '--h': pct(graph.nodeHeight, graph.height),
        } as CSSProperties
        const isActive = activeId === unit.id
        const ariaLabel = `${formatUnitIndex(index + 1)}. ${unit.title}. ${STATUS_LABELS[unit.effectiveStatus]}. Bậc ${level} trên 3, đích bậc ${target} ${levelName(target)}.`
        return (
          <Link
            key={unit.id}
            to={`/roadmap/units/${unit.id}`}
            className={isActive ? 'map-node is-active' : 'map-node'}
            data-state={unit.effectiveStatus}
            style={style}
            aria-label={ariaLabel}
            onMouseEnter={() => onActiveChange(unit.id)}
            onMouseLeave={() => onActiveChange(null)}
            onFocus={() => onActiveChange(unit.id)}
            onBlur={() => onActiveChange(null)}
          >
            <span className="map-node-top">
              <span className="map-node-index">{formatUnitIndex(index + 1)}</span>
              <span className="map-node-state">{STATUS_SHORT[unit.effectiveStatus]}</span>
            </span>
            <span className="map-node-title">{unit.title}</span>
            <span className="map-node-ruler" aria-hidden="true">
              {[1, 2, 3].map((step) => (
                <span
                  key={step}
                  className={[
                    'mini-pip',
                    level >= step ? 'is-on' : '',
                    target === step ? 'is-target' : '',
                  ]
                    .filter(Boolean)
                    .join(' ')}
                />
              ))}
            </span>
          </Link>
        )
      })}
    </div>
  )
}
