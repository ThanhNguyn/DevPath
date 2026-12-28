export type LearningStatus =
  | 'placed_out'
  | 'evidenced'
  | 'in_progress'
  | 'debt'
  | 'proposed'
  | 'not_started'

export type UnitSummary = {
  id: string
  module: string
  order_hint: number
  title: string
  summary: string
  domain: string
  target_level: number
  prereq_ids: string[]
  status: string
  current_level: number
  last_observed_at: string | null
  learning_status: LearningStatus
}

export type PrereqRef = {
  id: string
  title: string
  target_level: number
}

export type UnitDetail = UnitSummary & {
  prereqs: PrereqRef[]
}

export class ApiError extends Error {
  status: number
  code?: string

  constructor(message: string, status: number, code?: string) {
    super(message)
    this.name = 'ApiError'
    this.status = status
    this.code = code
  }
}

const UNITS_TIMEOUT_MS = 8000

async function requestJson<T>(url: string): Promise<T> {
  let response: Response
  try {
    response = await fetch(url, { signal: AbortSignal.timeout(UNITS_TIMEOUT_MS) })
  } catch {
    throw new ApiError('Không gọi được backend. Kiểm tra backend đã chạy chưa.', 0)
  }

  if (!response.ok) {
    let code: string | undefined
    let message = `Yêu cầu thất bại: HTTP ${response.status}`
    try {
      const body = (await response.json()) as {
        error?: { code?: string; message?: string }
        detail?: string
      }
      if (body.error?.code) code = body.error.code
      if (body.error?.message) message = body.error.message
    } catch {
      // Giữ thông báo mặc định khi body không phải JSON.
    }
    throw new ApiError(message, response.status, code)
  }

  return (await response.json()) as T
}

export function fetchUnits(module?: string): Promise<UnitSummary[]> {
  const query = module ? `?module=${encodeURIComponent(module)}` : ''
  return requestJson<UnitSummary[]>(`/api/units${query}`)
}

export function fetchUnit(unitId: string): Promise<UnitDetail> {
  return requestJson<UnitDetail>(`/api/units/${encodeURIComponent(unitId)}`)
}
