import type { LearningStatus } from '../api/client'
import { STATUS_LABELS } from '../lib/status'

type StatusChipProps = {
  status: LearningStatus
}

export function StatusChip({ status }: StatusChipProps) {
  return (
    <span className="status-chip" data-status={status}>
      <span className="status-glyph" aria-hidden="true" />
      {STATUS_LABELS[status]}
    </span>
  )
}
