import type { ReactNode } from 'react'

type EmptyStateProps = {
  title: string
  description: string
  label?: string
  actions?: ReactNode
  titleAs?: 'h1' | 'h2'
}

export function EmptyState({
  title,
  description,
  label,
  actions,
  titleAs = 'h2',
}: EmptyStateProps) {
  const TitleTag = titleAs
  return (
    <div className="empty-state">
      {label ? <span className="badge">{label}</span> : null}
      <TitleTag className="empty-state-title">{title}</TitleTag>
      <p className="empty-state-text">{description}</p>
      {actions ? <div className="empty-state-actions">{actions}</div> : null}
    </div>
  )
}
