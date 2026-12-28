import type { ReactNode } from 'react'

type PageHeaderProps = {
  title: ReactNode
  description?: string
}

export function PageHeader({ title, description }: PageHeaderProps) {
  return (
    <header className="page-header">
      <h1 className="page-title">{title}</h1>
      {description ? <p className="page-description">{description}</p> : null}
    </header>
  )
}
