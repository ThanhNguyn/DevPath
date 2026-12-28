import { Button } from './Button'

type ErrorStateProps = {
  title: string
  description: string
  retrying?: boolean
  onRetry: () => void
}

export function ErrorState({
  title,
  description,
  retrying = false,
  onRetry,
}: ErrorStateProps) {
  return (
    <div className="error-state" role="alert">
      <p className="error-title">{title}</p>
      <p className="error-text">{description}</p>
      <Button onClick={onRetry} disabled={retrying}>
        {retrying ? 'Đang thử lại…' : 'Thử lại'}
      </Button>
    </div>
  )
}
