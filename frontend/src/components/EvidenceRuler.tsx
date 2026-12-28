import { clampLevel, levelName } from '../lib/status'

type EvidenceRulerProps = {
  level: number
  target?: number
  tone?: 'paper' | 'dark' | 'ochre'
  size?: 'sm' | 'md' | 'lg'
  showText?: boolean
}

export function EvidenceRuler({
  level,
  target,
  tone = 'paper',
  size = 'sm',
  showText = false,
}: EvidenceRulerProps) {
  const safeLevel = clampLevel(level)
  const safeTarget = target === undefined ? undefined : clampLevel(target)
  const summary =
    safeLevel === 0
      ? `Chưa có bằng chứng${safeTarget ? `, đích bậc ${safeTarget} ${levelName(safeTarget)}` : ''}`
      : `Bằng chứng bậc ${safeLevel} trên 3, ${levelName(safeLevel)}${
          safeTarget ? `, đích bậc ${safeTarget} ${levelName(safeTarget)}` : ''
        }`

  return (
    <span className="ruler-wrap" data-tone={tone} data-size={size}>
      <span className="ruler" aria-hidden="true">
        {[1, 2, 3].map((step) => {
          const classes = ['ruler-pip']
          if (safeLevel >= step) classes.push('is-on')
          if (safeTarget === step) classes.push('is-target')
          return <span key={step} className={classes.join(' ')} />
        })}
      </span>
      <span className="sr-only">{summary}</span>
      {showText ? (
        <span className="ruler-text" aria-hidden="true">
          {safeLevel === 0 ? 'Chưa có bằng chứng' : `Bậc ${safeLevel}/3 · ${levelName(safeLevel)}`}
        </span>
      ) : null}
    </span>
  )
}
