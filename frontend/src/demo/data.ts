import type { LearningStatus } from '../api/client'

export type DemoUnitProgress = {
  status: LearningStatus
  level: number
  lastObservedAt: string | null
}

export type DebtItem = {
  id: string
  unitId: string
  title: string
  note: string
  blocker: boolean
  createdAt: string
}

export type WarmupQuestion = {
  unitId: string
  unitTitle: string
  prompt: string
  code: string
  options: { id: string; label: string }[]
  correctId: string
  explanation: string
  focusNote: string
}

export type DemoAttempt = {
  label: string
  outcome: 'pass' | 'fail' | 'info'
  date: string
  note: string
}

/**
 * Trạng thái minh hoạ cho catalog Python thật (15 unit seed).
 * Chỉ dùng khi "Lớp minh hoạ demo" bật; tắt đi sẽ thấy đúng dữ liệu backend (tất cả chưa học, bậc 0).
 */
export const DEMO_UNIT_PROGRESS: Record<string, DemoUnitProgress> = {
  'py-setup': { status: 'evidenced', level: 1, lastObservedAt: '2026-12-18' },
  'py-syntax': { status: 'evidenced', level: 2, lastObservedAt: '2026-12-20' },
  'py-control-flow': { status: 'evidenced', level: 2, lastObservedAt: '2026-12-22' },
  'py-strings': { status: 'evidenced', level: 2, lastObservedAt: '2026-12-24' },
  'py-functions': { status: 'in_progress', level: 1, lastObservedAt: '2026-12-27' },
  'py-collections': { status: 'in_progress', level: 1, lastObservedAt: '2026-12-26' },
  'py-files-json': { status: 'debt', level: 0, lastObservedAt: '2026-12-25' },
  'py-errors': { status: 'not_started', level: 0, lastObservedAt: null },
  'py-modules': { status: 'not_started', level: 0, lastObservedAt: null },
  'py-typing': { status: 'not_started', level: 0, lastObservedAt: null },
  'py-oop': { status: 'not_started', level: 0, lastObservedAt: null },
  'py-decorators-generators': { status: 'not_started', level: 0, lastObservedAt: null },
  'py-async': { status: 'not_started', level: 0, lastObservedAt: null },
  'py-testing': { status: 'not_started', level: 0, lastObservedAt: null },
  'py-debugging': { status: 'not_started', level: 0, lastObservedAt: null },
}

export const DEMO_UNIT_HISTORY: Record<string, DemoAttempt[]> = {
  'py-functions': [
    {
      label: 'Probe',
      outcome: 'pass',
      date: '2026-12-27',
      note: 'Nhận ra tham số mặc định chỉ được tạo một lần.',
    },
    {
      label: 'Prove · lần 1',
      outcome: 'fail',
      date: '2026-12-27',
      note: 'Thiếu tham số mặc định prefix trong chữ ký hàm.',
    },
    {
      label: 'Prove · lần 2',
      outcome: 'pass',
      date: '2026-12-27',
      note: 'Đạt bậc 1 — Giải thích.',
    },
  ],
  'py-files-json': [
    {
      label: 'Prove · lần 1',
      outcome: 'fail',
      date: '2026-12-25',
      note: 'Chưa phân biệt đường dẫn tương đối và thư mục làm việc.',
    },
    {
      label: 'Ghi nợ',
      outcome: 'info',
      date: '2026-12-25',
      note: 'Ghi nợ pathlib & JSON để quay lại sau khi vững collections.',
    },
  ],
  'py-control-flow': [
    {
      label: 'Prove',
      outcome: 'pass',
      date: '2026-12-22',
      note: 'Đạt bậc 2 — Tái tạo vòng lặp có điều kiện.',
    },
  ],
}

export const INITIAL_DEBTS: DebtItem[] = [
  {
    id: 'debt-python-demo-files-json',
    unitId: 'py-files-json',
    title: 'pathlib & JSON: chưa đọc được lỗi đường dẫn',
    note: 'Ghi nợ khi Prove chưa đạt — quay lại sau khi vững collections.',
    blocker: false,
    createdAt: '2026-12-25',
  },
]

export const DEMO_TODAY = {
  dateLabel: 'Thứ Hai · 28.12.2026',
  mainUnitId: 'py-functions',
  nextUnitId: 'py-errors',
  nextUnitTitle: 'Exception & xử lý lỗi',
} as const

export const WARMUP: WarmupQuestion = {
  unitId: 'py-control-flow',
  unitTitle: 'Rẽ nhánh & vòng lặp',
  prompt: 'Đoạn code sau in ra gì?',
  code: `for i in range(3):
    if i == 1:
        continue
    print(i, end=" ")`,
  options: [
    { id: 'a', label: '0 1 2' },
    { id: 'b', label: '0 2' },
    { id: 'c', label: '1 2' },
    { id: 'd', label: '0 1' },
  ],
  correctId: 'b',
  explanation:
    'continue bỏ qua phần còn lại của lần lặp hiện tại. Khi i = 1, lệnh print bị bỏ qua nên chỉ in 0 và 2.',
  focusNote: 'Ghi nợ: ôn lại continue/break trong vòng lặp',
}

export const DEMO_PROPOSAL = {
  id: 'proposal-venv-tools',
  unitId: 'py-venv-tools',
  title: 'Thêm unit “Quản lý dependency nâng cao”',
  reason:
    'Bạn hay cài package bằng pip toàn cục trong project cá nhân; một unit ngắn về requirements.txt và khoá phiên bản sẽ giảm lỗi môi trường.',
  impact: 'Thêm sau “Cài Python, venv & pip”; không đổi thứ tự các unit còn lại.',
  moduleLabel: 'python-foundations',
  afterUnitId: 'py-setup',
}

export const DEMO_DIFF = [
  {
    kind: 'add' as const,
    unitId: 'py-typing',
    label: 'Đưa “Type hints & dataclass” vào cửa sổ hoạt động',
    reason: 'Bạn đã có nền hàm và collections nên đọc type hints sẽ nhẹ hơn.',
  },
  {
    kind: 'reorder' as const,
    unitId: 'py-collections',
    label: 'Xếp “List, dict, set, tuple” trước “Hàm, tham số & phạm vi”',
    reason: 'Đang nợ file/JSON nên củng cố collections trước khi sang hàm.',
  },
  {
    kind: 'remove' as const,
    unitId: 'py-oop',
    label: 'Chuyển “Class, object & composition” sang cửa sổ sau',
    reason: 'Giữ cửa sổ hoạt động ở 15 unit theo đúng module python-foundations.',
  },
]

export const DEMO_PROFILE = {
  goal: 'Fullstack Developer (Python/FastAPI + React/TypeScript)',
  stack: 'Python · FastAPI · SQLAlchemy · PostgreSQL · TypeScript · React',
  module: 'python-foundations',
  githubHypothesis:
    'Đã quen cú pháp Python cơ bản (giả thuyết rút từ repo cá nhân — chưa quét thật trong bản demo).',
}

export const DEMO_ONBOARDING_STEPS = [
  {
    index: '01',
    title: 'Xác nhận đích & stack',
    detail: 'Chốt đích Fullstack và các công nghệ sẽ học. Sửa lại được về sau trong Settings.',
  },
  {
    index: '02',
    title: 'Tự khai ngắn & nối GitHub',
    detail: 'Khai báo ngắn được gắn nhãn “giả thuyết”. GitHub chỉ quét repo bạn chọn và cũng chỉ tạo giả thuyết.',
  },
  {
    index: '03',
    title: 'Chẩn đoán đầu vào',
    detail: '5–8 bài trải miền (giải thích, đọc code, viết code, thiết kế) để có bằng chứng ban đầu.',
  },
  {
    index: '04',
    title: 'Nhận bản đồ bằng chứng & cửa sổ đầu',
    detail: 'Bản đồ năng lực và roadmap cửa sổ đầu tiên được sinh từ bằng chứng chẩn đoán.',
  },
]
