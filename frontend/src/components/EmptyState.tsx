import { Card } from './Card'
import { Doodle, type DoodleVariant } from './Doodle'

type EmptyStateProps = {
  title: string
  description: string
  milestone: string
  doodle?: DoodleVariant
}

export function EmptyState({
  title,
  description,
  milestone,
  doodle = 'spark',
}: EmptyStateProps) {
  return (
    <Card className="empty-state">
      <Doodle variant={doodle} className="doodle-empty" />
      <h2 className="empty-state-title">{title}</h2>
      <p className="empty-state-text">{description}</p>
      <span className="badge">{milestone}</span>
    </Card>
  )
}
