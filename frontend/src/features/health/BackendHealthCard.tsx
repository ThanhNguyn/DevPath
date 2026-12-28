import { useState } from 'react'
import { useQuery } from '@tanstack/react-query'
import { Card } from '../../components/Card'
import { ErrorState } from '../../components/ErrorState'
import { LoadingState } from '../../components/LoadingState'
import { fetchHealth } from './api'

export function BackendHealthCard() {
  const [retryingFromError, setRetryingFromError] = useState(false)
  const health = useQuery({
    queryKey: ['health'],
    queryFn: fetchHealth,
    retry: false,
  })

  function handleRetry() {
    setRetryingFromError(true)
    void health.refetch().finally(() => setRetryingFromError(false))
  }

  const showError = retryingFromError || health.isError

  return (
    <Card>
      <h2 className="card-title">Kết nối backend</h2>
      <div className="card-body">
        {showError ? (
          <ErrorState
            title="Không kết nối được backend"
            description="Backend chưa chạy hoặc không phản hồi. Kiểm tra backend đã khởi động rồi bấm Thử lại."
            retrying={retryingFromError}
            onRetry={handleRetry}
          />
        ) : health.isPending ? (
          <LoadingState message="Đang kiểm tra kết nối backend…" />
        ) : (
          <p className="health-ok" role="status">
            <span className="health-dot" aria-hidden="true" />
            Backend OK
          </p>
        )}
      </div>
    </Card>
  )
}
