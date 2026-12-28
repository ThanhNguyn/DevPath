export type ProjectOpenState = 'in_progress' | 'locked'

export type ProjectInterviewQuestion = {
  id: string
  question: string
  hint: string
}

export type DemoProject = {
  id: string
  title: string
  moduleLabel: string
  summary: string
  openState: ProjectOpenState
  openCondition: string
  goal: string
  requirements: string[]
  constraints: string[]
  rubric: { name: string; detail: string }[]
  reviewDemo: string[]
  interview: ProjectInterviewQuestion[]
}

export const DEMO_PROJECTS: DemoProject[] = [
  {
    id: 'cli-expense-tracker',
    title: 'CLI ghi chép chi tiêu',
    moduleLabel: 'python-foundations',
    summary: 'Công cụ dòng lệnh ghi khoản chi vào file JSON, lọc theo tháng và in báo cáo ngắn.',
    openState: 'in_progress',
    openCondition: 'Đã mở: có bằng chứng bậc 2 ở 4 unit nền (cài môi trường, cú pháp, rẽ nhánh, chuỗi).',
    goal: 'Viết CLI ghi khoản chi (số tiền, nhóm, ghi chú, ngày) vào file JSON, đọc lại và in tổng theo tháng. Chạy được bằng lệnh python -m expense add/list/summary.',
    requirements: [
      'Thêm khoản chi từ dòng lệnh; kiểm tra số tiền là số dương.',
      'Lưu dữ liệu vào file JSON do người dùng chỉ định; không làm mất dữ liệu cũ khi ghi.',
      'Lệnh list in các khoản đã ghi; lệnh summary in tổng theo tháng.',
      'Có ít nhất 4 test pytest cho phần đọc/ghi và tính tổng.',
    ],
    constraints: [
      'Chỉ dùng thư viện chuẩn (argparse, json, pathlib, datetime).',
      'Không cần giao diện web hay cơ sở dữ liệu.',
      'AI hỗ trợ tự do; phần vấn đáp quyết định bạn có vững hay không.',
    ],
    rubric: [
      { name: 'Đúng chức năng', detail: 'Các lệnh add/list/summary chạy đúng với dữ liệu mẫu và dữ liệu rỗng.' },
      { name: 'Cấu trúc & module', detail: 'Tách phần đọc/ghi file, xử lý tham số và định dạng báo cáo thành hàm/module rõ ràng.' },
      { name: 'Xử lý lỗi', detail: 'File thiếu, JSON hỏng hoặc số tiền sai cho thông báo dễ hiểu, không in traceback dài.' },
      { name: 'Test', detail: 'Test kiểm tra ghi/đọc lại và cộng tổng; đọc được khi test fail.' },
    ],
    reviewDemo: [
      'Đã nộp bài (demo). Báo cáo review thật cần AI đọc repo, chưa chạy trong bản demo.',
      'Ghi chú review mẫu: kiểm tra lại trường hợp file JSON rỗng và tháng không có khoản chi.',
      'Ghi chú review mẫu: bảo đảm ghi file theo đường dẫn tạm rồi đổi tên để không mất dữ liệu cũ.',
    ],
    interview: [
      {
        id: 'q1',
        question: 'Khi ghi khoản chi, bạn ghi đè hay ghi nối vào file JSON? Chỉ vào hàm xử lý và giải thích vì sao chọn cách đó.',
        hint: 'Nêu tên file/hàm và điều gì xảy ra nếu chương trình dừng giữa lúc ghi.',
      },
      {
        id: 'q2',
        question: 'Nếu file JSON bị hỏng hoặc chưa tồn tại, chương trình xử lý thế nào? Đổi gì trong code để thông báo dễ hiểu hơn?',
        hint: 'Chỉ vào chỗ bắt lỗi và thông báo trả về cho người dùng.',
      },
      {
        id: 'q3',
        question: 'Bạn tính tổng theo tháng như thế nào? Nếu dữ liệu có 100.000 khoản chi thì chỗ nào cần sửa?',
        hint: 'Giải thích cách nhóm theo tháng và chi phí thời gian của cách làm hiện tại.',
      },
    ],
  },
  {
    id: 'fastapi-notes-api',
    title: 'API ghi chú với FastAPI',
    moduleLabel: 'fastapi-core',
    summary: 'REST API ghi chú có xác thực, phân trang và test tự động.',
    openState: 'locked',
    openCondition: 'Mở sau khi cổng “CLI ghi chép chi tiêu” đạt vấn đáp.',
    goal: '',
    requirements: [],
    constraints: [],
    rubric: [],
    reviewDemo: [],
    interview: [],
  },
  {
    id: 'fullstack-booking',
    title: 'Đặt lịch full-stack',
    moduleLabel: 'fullstack-capstone',
    summary: 'Đặt lịch hẹn với FastAPI, PostgreSQL và React; có phân quyền và deploy.',
    openState: 'locked',
    openCondition: 'Mở sau khi hoàn tất module FastAPI & React và cổng API ghi chú đạt.',
    goal: '',
    requirements: [],
    constraints: [],
    rubric: [],
    reviewDemo: [],
    interview: [],
  },
]

export const PROJECT_STATUS_LABELS = {
  in_progress: 'Đang làm',
  locked: 'Chờ mở',
  submitted: 'Chờ vấn đáp',
  passed: 'Đạt',
  needs_work: 'Cần bổ sung',
} as const

export type ProjectDisplayStatus = keyof typeof PROJECT_STATUS_LABELS

export const MIN_INTERVIEW_ANSWER = 15

export function findDemoProject(projectId: string | undefined): DemoProject | undefined {
  return DEMO_PROJECTS.find((project) => project.id === projectId)
}

export function deriveProjectStatus(
  project: DemoProject,
  hasSubmission: boolean,
  outcome: 'none' | 'passed' | 'needs_work',
): ProjectDisplayStatus {
  if (project.openState === 'locked') return 'locked'
  if (outcome === 'passed') return 'passed'
  if (outcome === 'needs_work') return 'needs_work'
  if (hasSubmission) return 'submitted'
  return 'in_progress'
}
