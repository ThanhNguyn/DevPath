import type { ReactNode } from 'react'

type MarkColor = 'yellow' | 'orange' | 'teal'

type MarkProps = {
  children: ReactNode
  color?: MarkColor
}

export function Mark({ children, color = 'yellow' }: MarkProps) {
  return (
    <span className={color === 'yellow' ? 'mark' : `mark mark-${color}`}>
      {children}
    </span>
  )
}
