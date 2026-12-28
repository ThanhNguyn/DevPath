import type { LearningStatus } from '../api/client'

export const LEVEL_NAMES = ['Chưa có', 'Giải thích', 'Tái tạo', 'Chẩn đoán'] as const

export const LEVEL_DESCRIPTIONS = [
  'Chưa ghi nhận bằng chứng nào.',
  'Giải thích được tác dụng và vấn đề mà kiến thức giải quyết.',
  'Tự viết lại được đoạn code ngắn đúng chức năng với 1–3 cú pháp trọng tâm.',
  'Đọc code lạ, chỉ ra lỗi hoặc quyết định thiết kế và giải thích được vì sao.',
] as const

export const STATUS_LABELS: Record<LearningStatus, string> = {
  placed_out: 'Đã vững từ chẩn đoán',
  evidenced: 'Có bằng chứng',
  in_progress: 'Đang học',
  debt: 'Nợ',
  proposed: 'Mới',
  not_started: 'Chưa học',
}

export const STATUS_SHORT: Record<LearningStatus, string> = {
  placed_out: 'Vững',
  evidenced: 'Bằng chứng',
  in_progress: 'Đang học',
  debt: 'Nợ',
  proposed: 'Mới',
  not_started: 'Chưa học',
}

export const LEARNING_STATUSES: LearningStatus[] = [
  'not_started',
  'in_progress',
  'evidenced',
  'placed_out',
  'debt',
  'proposed',
]

export function levelName(level: number): string {
  return LEVEL_NAMES[Math.min(3, Math.max(0, Math.round(level)))]
}

export function clampLevel(level: number): number {
  return Math.min(3, Math.max(0, Math.round(level)))
}

/** Định dạng ngày dạng dd.mm.yyyy từ chuỗi ISO (không phụ thuộc múi giờ). */
export function formatDate(iso: string | null | undefined): string {
  if (!iso) return '—'
  const match = /^(\d{4})-(\d{2})-(\d{2})/.exec(iso)
  if (!match) return '—'
  return `${match[3]}.${match[2]}.${match[1]}`
}

/** Định dạng giờ HH:mm theo giờ máy người dùng. */
export function formatDateTime(iso: string | null | undefined): string {
  if (!iso) return '—'
  const date = new Date(iso)
  if (Number.isNaN(date.getTime())) return '—'
  const hours = String(date.getHours()).padStart(2, '0')
  const minutes = String(date.getMinutes()).padStart(2, '0')
  return `${hours}:${minutes}`
}
