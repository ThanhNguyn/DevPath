type HealthResponse = {
  status: 'ok'
}

const HEALTH_TIMEOUT_MS = 5000

export async function fetchHealth(): Promise<HealthResponse> {
  const response = await fetch('/api/health', {
    signal: AbortSignal.timeout(HEALTH_TIMEOUT_MS),
  })
  if (!response.ok) {
    throw new Error(`Health check failed: HTTP ${response.status}`)
  }
  const data: unknown = await response.json()
  if (
    typeof data !== 'object' ||
    data === null ||
    (data as { status?: unknown }).status !== 'ok'
  ) {
    throw new Error('Health check failed: unexpected response')
  }
  return data as HealthResponse
}
