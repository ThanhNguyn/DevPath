import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { fireEvent, screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { CATALOG_UNITS, catalogUnitDetail } from '../test/catalogFixture'
import { renderApp } from '../test/renderApp'
import { buildCapabilityGraph } from '../lib/capabilityGraph'

function jsonResponse(body: unknown, status = 200): Response {
  return {
    ok: status >= 200 && status < 300,
    status,
    json: async () => body,
  } as unknown as Response
}

let fetchMock: ReturnType<typeof vi.fn>

beforeEach(() => {
  fetchMock = vi.fn(async (input: RequestInfo | URL) => {
    const url = String(input)
    if (url === '/api/health') return jsonResponse({ status: 'ok' })
    if (url === '/api/units') return jsonResponse(CATALOG_UNITS)
    const match = /^\/api\/units\/(.+)$/.exec(url)
    if (match) {
      const id = decodeURIComponent(match[1])
      const detail = catalogUnitDetail(id)
      if (detail) return jsonResponse(detail)
      return jsonResponse(
        { error: { code: 'unit_not_found', message: 'Unit not found' } },
        404,
      )
    }
    return jsonResponse({ error: { code: 'not_found', message: 'Not found' } }, 404)
  })
  vi.stubGlobal('fetch', fetchMock)
})

afterEach(() => {
  vi.unstubAllGlobals()
  vi.restoreAllMocks()
})

type ActiveTab = 'Today' | 'Roadmap' | 'Projects' | 'Settings' | null

const routeCases: Array<{
  path: string
  heading: RegExp | string
  activeTab: ActiveTab
  hasHeader: boolean
  demoChip: boolean
}> = [
  {
    path: '/',
    heading: 'Việc chính hôm nay',
    activeTab: 'Today',
    hasHeader: true,
    demoChip: true,
  },
  {
    path: '/onboarding',
    heading: /Bắt đầu từ bằng chứng/,
    activeTab: null,
    hasHeader: false,
    demoChip: true,
  },
  {
    path: '/session/py-functions',
    heading: 'Session · Hàm, tham số & phạm vi',
    activeTab: null,
    hasHeader: true,
    demoChip: true,
  },
  {
    path: '/roadmap',
    heading: /Bản đồ năng lực/,
    activeTab: 'Roadmap',
    hasHeader: true,
    demoChip: true,
  },
  {
    path: '/roadmap/units/py-functions',
    heading: 'Hàm, tham số & phạm vi',
    activeTab: 'Roadmap',
    hasHeader: true,
    demoChip: true,
  },
  {
    path: '/roadmap/units/khong-co',
    heading: 'Không tìm thấy unit',
    activeTab: 'Roadmap',
    hasHeader: true,
    demoChip: false,
  },
  {
    path: '/projects',
    heading: 'Cổng project',
    activeTab: 'Projects',
    hasHeader: true,
    demoChip: true,
  },
  {
    path: '/projects/cli-expense-tracker',
    heading: 'CLI ghi chép chi tiêu',
    activeTab: 'Projects',
    hasHeader: true,
    demoChip: true,
  },
  {
    path: '/projects/fastapi-notes-api',
    heading: 'API ghi chú với FastAPI',
    activeTab: 'Projects',
    hasHeader: true,
    demoChip: true,
  },
  {
    path: '/projects/khong-co',
    heading: 'Không tìm thấy project',
    activeTab: 'Projects',
    hasHeader: true,
    demoChip: false,
  },
  {
    path: '/settings',
    heading: 'Settings',
    activeTab: 'Settings',
    hasHeader: true,
    demoChip: true,
  },
  {
    path: '/settings/khong-co',
    heading: 'Không tìm thấy trang',
    activeTab: null,
    hasHeader: true,
    demoChip: false,
  },
  {
    path: '/khong-co',
    heading: 'Không tìm thấy trang',
    activeTab: null,
    hasHeader: true,
    demoChip: false,
  },
]

function activeTabLabel(container: HTMLElement): string | null {
  const active = container.querySelector('.nav-link[aria-current="page"]')
  return active?.textContent?.trim() ?? null
}

describe('AppRoutes', () => {
  it.each(routeCases)(
    'route $path hiển thị đúng trang, tab active và nhãn dữ liệu',
    async ({ path, heading, activeTab, hasHeader, demoChip }) => {
      const { container } = renderApp(path)

      const title = await screen.findByRole('heading', { level: 1, name: heading })
      expect(title).toBeTruthy()
      expect(activeTabLabel(container)).toBe(activeTab)
      expect(container.querySelectorAll('.nav-link[aria-current="page"]').length).toBe(
        activeTab ? 1 : 0,
      )
      expect(container.querySelector('.site-header') !== null).toBe(hasHeader)
      expect(container.querySelectorAll('.demo-chip').length > 0).toBe(demoChip)
    },
  )

  it('click qua lại các tab chính và Settings đổi route đúng, tab active đổi theo', async () => {
    const user = userEvent.setup()
    const { container } = renderApp('/')

    expect(
      await screen.findByRole('heading', { level: 1, name: 'Việc chính hôm nay' }),
    ).toBeTruthy()

    await user.click(screen.getByRole('link', { name: 'Roadmap' }))
    expect(
      await screen.findByRole('heading', { level: 1, name: /Bản đồ năng lực/ }),
    ).toBeTruthy()
    expect(activeTabLabel(container)).toBe('Roadmap')

    await user.click(screen.getByRole('link', { name: 'Projects' }))
    expect(screen.getByRole('heading', { level: 1, name: 'Cổng project' })).toBeTruthy()
    expect(activeTabLabel(container)).toBe('Projects')

    await user.click(screen.getByRole('link', { name: 'Settings' }))
    expect(screen.getByRole('heading', { level: 1, name: 'Settings' })).toBeTruthy()
    expect(activeTabLabel(container)).toBe('Settings')

    await user.click(screen.getByRole('link', { name: 'Today' }))
    expect(screen.getByRole('heading', { level: 1, name: 'Việc chính hôm nay' })).toBeTruthy()
    expect(activeTabLabel(container)).toBe('Today')
  })

  it('404: nút "Về Today" dẫn về trang Today', async () => {
    const user = userEvent.setup()
    const { container } = renderApp('/khong-co')

    expect(
      await screen.findByRole('heading', { level: 1, name: 'Không tìm thấy trang' }),
    ).toBeTruthy()
    expect(activeTabLabel(container)).toBeNull()
    const cta = screen.getByRole('link', { name: 'Về Today' })
    expect(cta.getAttribute('href')).toBe('/')

    await user.click(cta)
    expect(screen.getByRole('heading', { level: 1, name: 'Việc chính hôm nay' })).toBeTruthy()
    expect(activeTabLabel(container)).toBe('Today')
  })

  it('Onboarding có 4 bước và CTA vào Today', async () => {
    const user = userEvent.setup()
    renderApp('/onboarding')

    expect(
      await screen.findByRole('heading', { level: 1, name: /Bắt đầu từ bằng chứng/ }),
    ).toBeTruthy()
    const steps = screen.getByRole('list', { name: 'Các bước onboarding' })
    expect(within(steps).getAllByRole('listitem').length).toBe(4)
    expect(screen.getByRole('link', { name: 'Xem bản đồ năng lực' }).getAttribute('href')).toBe(
      '/roadmap',
    )

    await user.click(screen.getByRole('link', { name: 'Vào Today' }))
    expect(screen.getByRole('heading', { level: 1, name: 'Việc chính hôm nay' })).toBeTruthy()
  })
})

describe('Today', () => {
  it('hiển thị việc chính lấy từ catalog thật và các khối hàng đợi', async () => {
    const { container } = renderApp('/')

    const mainTitle = await screen.findByRole('heading', {
      level: 2,
      name: 'Hàm, tham số & phạm vi',
    })
    expect(mainTitle.querySelector('.hl')?.textContent).toBe('Hàm, tham số & phạm vi')
    expect(container.querySelectorAll('.hl').length).toBe(1)
    expect(screen.getByRole('link', { name: 'Vào phiên học' }).getAttribute('href')).toBe(
      '/session/py-functions',
    )
    expect(screen.getByRole('heading', { level: 3, name: /Nợ kiến thức/ }).textContent).toContain(
      '1',
    )
    expect(screen.getByRole('link', { name: 'CLI ghi chép chi tiêu' }).getAttribute('href')).toBe(
      '/projects/cli-expense-tracker',
    )
    expect(
      screen.getByRole('link', { name: /Xem đề xuất & diff trên Roadmap/ }).getAttribute('href'),
    ).toBe('/roadmap#de-xuat')
  })

  it('warm-up chọn sai báo đáp án đúng, ghi vào nợ và tăng hàng đợi', async () => {
    const user = userEvent.setup()
    renderApp('/')

    await screen.findByRole('heading', { level: 2, name: 'Hàm, tham số & phạm vi' })
    await user.click(screen.getByRole('radio', { name: /0 1 2/ }))
    await user.click(screen.getByRole('button', { name: 'Kiểm tra' }))

    expect(screen.getByText(/Chưa đúng\. Đáp án đúng là 0 2\./)).toBeTruthy()
    expect(screen.getByText(/continue bỏ qua phần còn lại/)).toBeTruthy()

    await user.click(screen.getByRole('button', { name: 'Ghi vào nợ' }))
    expect(screen.getByText('Đã ghi vào nợ — không chặn.')).toBeTruthy()
    expect(
      screen.getByRole('link', { name: 'Ôn continue/break trong vòng lặp' }).getAttribute('href'),
    ).toBe('/roadmap/units/py-control-flow')
    expect(screen.getByRole('heading', { level: 3, name: /Nợ kiến thức/ }).textContent).toContain(
      '2',
    )
  })

  it('warm-up chọn đúng báo đáp án và bỏ qua được', async () => {
    const user = userEvent.setup()
    renderApp('/')

    await screen.findByRole('heading', { level: 2, name: 'Hàm, tham số & phạm vi' })
    await user.click(screen.getByRole('button', { name: 'Bỏ qua' }))
    expect(screen.getByText('Đã bỏ qua warm-up hôm nay.')).toBeTruthy()
    await user.click(screen.getByRole('button', { name: 'Làm warm-up' }))

    await user.click(screen.getByRole('radio', { name: /^0 2$/ }))
    await user.click(screen.getByRole('button', { name: 'Kiểm tra' }))
    expect(screen.getByText('Đúng. Đáp án 0 2.')).toBeTruthy()
    expect(screen.queryByRole('button', { name: 'Ghi vào nợ' })).toBeNull()
  })
})

describe('Roadmap', () => {
  it('dựng bản đồ 15 node + cạnh thật, cửa sổ 15 unit và lưới bằng chứng', async () => {
    const { container } = renderApp('/roadmap')

    await screen.findByRole('heading', { level: 1, name: /Bản đồ năng lực/ })
    await screen.findByRole('heading', { level: 2, name: 'Python Foundations' })

    const graph = buildCapabilityGraph(CATALOG_UNITS)
    expect(container.querySelectorAll('.map-node').length).toBe(15)
    expect(container.querySelectorAll('.map-edge').length).toBe(graph.edgeCount)
    expect(container.querySelectorAll('.ledger-row').length).toBe(15)
    expect(container.querySelectorAll('.lattice tbody tr').length).toBe(15)
    expect(screen.getByText('15 node', { exact: false })).toBeTruthy()

    // Rê chuột vào node làm sáng các cạnh tiên quyết liên quan.
    const functionsNode = container.querySelector<HTMLAnchorElement>(
      '.map-node[href="/roadmap/units/py-functions"]',
    )
    expect(functionsNode).toBeTruthy()
    fireEvent.mouseEnter(functionsNode!)
    const relatedEdges = graph.edges.filter(
      (edge) => edge.from === 'py-functions' || edge.to === 'py-functions',
    ).length
    expect(container.querySelector('.map-edges.has-active')).toBeTruthy()
    expect(container.querySelectorAll('.map-edge.is-lit').length).toBe(relatedEdges)
    expect(screen.getByRole('status').textContent).toContain('Hàm, tham số & phạm vi')
    fireEvent.mouseLeave(functionsNode!)
    expect(container.querySelector('.map-edges.has-active')).toBeNull()
  })

  it('tắt lớp minh hoạ demo trả về dữ liệu backend thật và lưu lựa chọn', async () => {
    const user = userEvent.setup()
    const { container } = renderApp('/roadmap')

    await screen.findByRole('heading', { level: 2, name: 'Python Foundations' })
    const nonStartedBefore = container.querySelectorAll(
      '.ledger-row[data-status="not_started"]',
    ).length
    expect(nonStartedBefore).toBeLessThan(15)

    const toggle = screen.getByRole('checkbox', { name: /Lớp minh hoạ demo/ })
    await user.click(toggle)

    expect(
      container.querySelectorAll('.ledger-row[data-status="not_started"]').length,
    ).toBe(15)
    expect(container.querySelectorAll('.map-node[data-state="not_started"]').length).toBe(15)
    expect(screen.getByText('Dữ liệu backend thật')).toBeTruthy()
    expect(JSON.parse(window.localStorage.getItem('devpath.demo.v1') ?? '{}').demoLayer).toBe(false)

    await user.click(toggle)
    expect(
      container.querySelectorAll('.ledger-row[data-status="not_started"]').length,
    ).toBe(nonStartedBefore)
    expect(screen.queryByText('Dữ liệu backend thật')).toBeNull()
  })

  it('duyệt đề xuất, hoàn tác được và lưu trên máy này', async () => {
    const user = userEvent.setup()
    const { container } = renderApp('/roadmap')

    await screen.findByRole('heading', { level: 2, name: 'Python Foundations' })
    const proposal = container.querySelector('#de-xuat') as HTMLElement
    expect(within(proposal).getByRole('heading', { level: 3 }).textContent).toBe(
      'Thêm unit “Quản lý dependency nâng cao”',
    )

    await user.click(within(proposal).getByRole('button', { name: 'Duyệt' }))
    expect(
      within(proposal).getByText('Đã duyệt đề xuất (demo, chỉ lưu trên máy này).'),
    ).toBeTruthy()
    expect(JSON.parse(window.localStorage.getItem('devpath.demo.v1') ?? '{}').proposal).toBe(
      'accepted',
    )

    await user.click(within(proposal).getByRole('button', { name: 'Hoàn tác quyết định' }))
    expect(within(proposal).getByRole('button', { name: 'Duyệt' })).toBeTruthy()
    await user.click(within(proposal).getByRole('button', { name: 'Từ chối' }))
    expect(
      within(proposal).getByText('Đã từ chối đề xuất (demo, chỉ lưu trên máy này).'),
    ).toBeTruthy()
  })
})

describe('Unit detail', () => {
  it('hiển thị tiên quyết thật, unit phụ thuộc và đổi lớp minh hoạ', async () => {
    const user = userEvent.setup()
    const { container } = renderApp('/roadmap/units/py-files-json')

    expect(
      await screen.findByRole('heading', { level: 1, name: 'File, pathlib & JSON' }),
    ).toBeTruthy()
    expect(container.querySelectorAll('.hl').length).toBe(1)
    expect(container.querySelector('.status-chip')?.textContent).toContain('Nợ')
    expect(container.querySelector('.attempt-list')).toBeTruthy()
    expect(screen.getByRole('heading', { level: 2, name: 'Tiên quyết' })).toBeTruthy()
    expect(
      screen.getByRole('link', { name: 'String & định dạng chuỗi' }).getAttribute('href'),
    ).toBe('/roadmap/units/py-strings')
    expect(
      screen
        .getByRole('link', { name: 'List, dict, set, tuple & comprehension' })
        .getAttribute('href'),
    ).toBe('/roadmap/units/py-collections')
    expect(screen.getByRole('heading', { level: 2, name: 'Unit phụ thuộc trực tiếp' })).toBeTruthy()
    expect(
      screen.getByText('Chưa có unit nào phụ thuộc trực tiếp unit này trong cửa sổ hiện tại.'),
    ).toBeTruthy()
    expect(screen.getByRole('link', { name: 'Vào Session' }).getAttribute('href')).toBe(
      '/session/py-files-json',
    )

    const toggle = screen.getByRole('checkbox', { name: /Lớp minh hoạ demo/ })
    await user.click(toggle)
    expect(container.querySelector('.status-chip')?.textContent).toContain('Chưa học')
    expect(container.querySelector('.attempt-list')).toBeNull()
    expect(screen.getByText(/Backend chưa có API lịch sử thử/)).toBeTruthy()
  })
})

describe('Session', () => {
  it('đi Probe → Learn → Prove thất bại 2 lần → blocker → ghi nợ → Commit bậc 1', async () => {
    const user = userEvent.setup()
    const { container } = renderApp('/session/py-functions')

    expect(
      await screen.findByRole('heading', {
        level: 1,
        name: 'Session · Hàm, tham số & phạm vi',
      }),
    ).toBeTruthy()

    await user.click(screen.getByRole('radio', { name: /\[1\] \[1, 2\]/ }))
    await user.click(screen.getByRole('button', { name: 'Kiểm tra' }))
    expect(screen.getByText('Đúng. Bạn đã nắm được bẫy tham số mặc định.')).toBeTruthy()
    await user.click(screen.getByRole('button', { name: 'Sang Learn' }))

    expect(screen.getByRole('heading', { level: 2, name: 'Hàm, tham số & phạm vi' })).toBeTruthy()
    await user.type(screen.getByLabelText('Ghi chú của bạn'), 'Nhớ dùng None thay vì list mặc định.')
    expect(screen.getByText(/36 ký tự/)).toBeTruthy()
    await user.click(screen.getByRole('button', { name: 'Đã học xong' }))

    expect(screen.getByRole('heading', { level: 2, name: 'Viết hàm format_items' })).toBeTruthy()
    const codeInput = screen.getByLabelText('Bài làm Python')
    fireEvent.change(codeInput, { target: { value: 'def broken():\n    pass' } })
    await user.click(screen.getByRole('button', { name: 'Nộp bài' }))
    expect(screen.getByText('Chưa đạt — còn 1 lần thử.')).toBeTruthy()
    expect(screen.getAllByText('Chưa đạt').length).toBeGreaterThan(0)

    await user.click(screen.getByRole('button', { name: 'Nộp lại (lần 2/2)' }))
    const dialog = screen.getByRole('dialog', { name: 'Bạn đã dùng hết 2 lần thử' })
    expect(within(dialog).getByRole('button', { name: 'Học bổ sung (1 micro-task)' })).toBeTruthy()
    await user.click(within(dialog).getByRole('button', { name: 'Ghi nợ, tiếp tục' }))

    expect(
      screen.getByRole('heading', { level: 2, name: 'Phiên học đã hoàn tất' }),
    ).toBeTruthy()
    expect(screen.getByText('Bậc 1 · Giải thích')).toBeTruthy()
    expect(screen.getByText(/Tham số mặc định & phạm vi/)).toBeTruthy()
    expect(screen.getByRole('link', { name: 'Xem chi tiết unit' }).getAttribute('href')).toBe(
      '/roadmap/units/py-functions',
    )
    expect(container.querySelectorAll('.hl').length).toBe(1)

    const stored = JSON.parse(window.localStorage.getItem('devpath.demo.v1') ?? '{}')
    expect(stored.sessions['py-functions'].committedLevel).toBe(1)
    expect(stored.debts.some((item: { id: string }) => item.id === 'debt-session-py-functions')).toBe(
      true,
    )

    await user.click(screen.getByRole('link', { name: 'Về Today' }))
    await screen.findByRole('heading', { level: 2, name: 'Hàm, tham số & phạm vi' })
    expect(screen.getByRole('heading', { level: 3, name: 'Phiên đã lưu trên máy này' })).toBeTruthy()
    expect(screen.getByRole('link', { name: 'Tham số mặc định & phạm vi' })).toBeTruthy()
  })

  it('blocker → học bổ sung 1 micro-task → làm lại Prove đạt bậc 2', async () => {
    const user = userEvent.setup()
    renderApp('/session/py-functions')

    await screen.findByRole('heading', {
      level: 1,
      name: 'Session · Hàm, tham số & phạm vi',
    })
    await user.click(screen.getByRole('button', { name: 'Bỏ qua Probe' }))
    await user.click(screen.getByRole('button', { name: 'Đã học xong' }))

    const codeInput = screen.getByLabelText('Bài làm Python')
    fireEvent.change(codeInput, { target: { value: 'def broken():\n    pass' } })
    await user.click(screen.getByRole('button', { name: 'Nộp bài' }))
    await user.click(screen.getByRole('button', { name: 'Nộp lại (lần 2/2)' }))

    const dialog = screen.getByRole('dialog')
    await user.click(within(dialog).getByRole('button', { name: 'Học bổ sung (1 micro-task)' }))
    expect(screen.getByRole('heading', { level: 3, name: 'Viết lại hàm bằng vòng for' })).toBeTruthy()

    await user.click(screen.getByRole('button', { name: 'Đã xong micro-task' }))
    expect(screen.getByText('Đã học bổ sung 1 micro-task.')).toBeTruthy()
    expect(screen.getByText(/Bạn có lại 2 lần thử/)).toBeTruthy()

    const goodCode = `def format_items(items, prefix=""):
    body = ", ".join(str(item) for item in items)
    return f"{prefix}: {body}" if prefix else body`
    fireEvent.change(screen.getByLabelText('Bài làm Python'), { target: { value: goodCode } })
    await user.click(screen.getByRole('button', { name: 'Nộp bài' }))
    expect(screen.getByText('Đạt cả 3 tiêu chí.')).toBeTruthy()
    await user.click(screen.getByRole('button', { name: 'Sang Commit' }))

    expect(
      screen.getByRole('heading', { level: 2, name: 'Phiên học đã hoàn tất' }),
    ).toBeTruthy()
    expect(screen.getByText('Bậc 2 · Tái tạo')).toBeTruthy()
    expect(screen.getByText('Không có nợ mới từ phiên này.')).toBeTruthy()
    expect(screen.getByText(/1 micro-task học bổ sung/)).toBeTruthy()
  })

  it('unit khác chưa có nội dung demo thì chỉ sang unit demo, không bịa bài học', async () => {
    renderApp('/session/py-syntax')

    expect(
      await screen.findByRole('heading', {
        level: 1,
        name: 'Session · Biến, kiểu dữ liệu & toán tử',
      }),
    ).toBeTruthy()
    expect(
      screen.getByRole('heading', {
        level: 2,
        name: 'Session của unit này chưa có nội dung demo',
      }),
    ).toBeTruthy()
    expect(
      screen.getByRole('link', { name: 'Mở Session demo (py-functions)' }).getAttribute('href'),
    ).toBe('/session/py-functions')
  })
})

describe('Projects', () => {
  it('nộp repo demo, bắt lỗi vấn đáp chưa đủ và chốt đạt sau khi trả lời', async () => {
    const user = userEvent.setup()
    const { container } = renderApp('/projects/cli-expense-tracker')

    expect(
      await screen.findByRole('heading', { level: 1, name: 'CLI ghi chép chi tiêu' }),
    ).toBeTruthy()
    expect(container.querySelector('.project-chip')?.textContent).toContain('Đang làm')

    await user.click(screen.getByRole('button', { name: 'Nộp bài (demo)' }))
    expect(screen.getByText(/Nhập URL repo bắt đầu bằng/)).toBeTruthy()
    expect(screen.getByText('Nhập tên nhánh hoặc mã commit bạn muốn chấm.')).toBeTruthy()

    await user.type(
      screen.getByLabelText('Repo URL'),
      'https://github.com/ban/cli-expense-tracker',
    )
    await user.type(screen.getByLabelText('Nhánh hoặc commit'), 'main')
    await user.click(screen.getByRole('button', { name: 'Nộp bài (demo)' }))

    expect(
      screen.getByRole('link', { name: /https:\/\/github\.com\/ban\/cli-expense-tracker/ }),
    ).toBeTruthy()
    expect(screen.getAllByText('Chờ vấn đáp').length).toBeGreaterThan(0)
    expect(screen.getByText(/AI review sản phẩm \(mẫu demo\)/)).toBeTruthy()

    await user.click(screen.getByRole('button', { name: 'Chốt vấn đáp (demo)' }))
    expect(screen.getByText(/Trả lời cụ thể hơn ở câu 1, 2, 3/)).toBeTruthy()

    const answers = [
      'Hàm save_expenses trong expenses.py đọc file cũ rồi ghi ra file tạm.',
      'Hàm load_expenses bắt json.JSONDecodeError và trả về danh sách rỗng kèm thông báo.',
      'Hàm summarize gom theo tháng một lượt; với 100.000 khoản nên tránh đọc lại file.',
    ]
    answers.forEach((answer, index) => {
      fireEvent.change(document.getElementById(`interview-q${index + 1}`)!, {
        target: { value: answer },
      })
    })
    await user.click(screen.getByRole('button', { name: 'Chốt vấn đáp (demo)' }))

    expect(screen.getByText('Đạt vấn đáp (demo).')).toBeTruthy()
    expect(screen.getAllByText(/Bằng chứng bậc 2/).length).toBeGreaterThan(0)
    expect(screen.queryByRole('button', { name: 'Chốt vấn đáp (demo)' })).toBeNull()
    expect(container.querySelector('.status-chip, .project-chip')?.textContent).toContain('Đạt')

    await user.click(screen.getByRole('link', { name: /← Projects/ }))
    expect(screen.getByRole('heading', { level: 1, name: 'Cổng project' })).toBeTruthy()
    const row = screen
      .getByRole('link', { name: 'CLI ghi chép chi tiêu' })
      .closest('.project-row') as HTMLElement
    expect(row.getAttribute('data-status')).toBe('passed')
    expect(within(row).getByText('Đạt')).toBeTruthy()
  })

  it('project khoá chỉ hiện điều kiện mở cổng, không có form nộp bài', async () => {
    const { container } = renderApp('/projects/fastapi-notes-api')

    expect(
      await screen.findByRole('heading', { level: 1, name: 'API ghi chú với FastAPI' }),
    ).toBeTruthy()
    expect(screen.getByRole('heading', { level: 2, name: 'Điều kiện mở cổng' })).toBeTruthy()
    expect(
      screen.getAllByText('Mở sau khi cổng “CLI ghi chép chi tiêu” đạt vấn đáp.').length,
    ).toBeGreaterThan(0)
    expect(container.querySelector('.project-chip')?.textContent).toContain('Chờ mở')
    expect(screen.queryByRole('button', { name: 'Nộp bài (demo)' })).toBeNull()
  })
})

describe('Settings', () => {
  it('có 4 mục cài đặt, chấm Backend OK và không dùng highlight', async () => {
    const { container } = renderApp('/settings')

    expect(await screen.findByText('Backend OK')).toBeTruthy()
    expect(screen.getByRole('heading', { level: 1, name: 'Settings' })).toBeTruthy()
    expect(container.querySelectorAll('.settings-section').length).toBe(4)
    expect(
      Array.from(container.querySelectorAll('.settings-section > .card-title')).map(
        (el) => el.textContent,
      ),
    ).toEqual(['Kết nối backend', 'Hồ sơ đích & stack', 'GitHub', 'Xuất dữ liệu'])
    expect(container.querySelector('.health-dot')).toBeTruthy()
    expect(container.querySelectorAll('.mark, .doodle, .card').length).toBe(0)
    expect(container.querySelectorAll('.hl').length).toBe(0)
    expect(screen.getByText(/không có ô nhập token/)).toBeTruthy()
    expect(screen.getByText(/giả thuyết rút từ repo cá nhân/)).toBeTruthy()
  })

  it('lưu hồ sơ vào localStorage, xuất JSON mẫu và đặt lại dữ liệu demo', async () => {
    const user = userEvent.setup()
    const clickSpy = vi
      .spyOn(HTMLAnchorElement.prototype, 'click')
      .mockImplementation(() => undefined)
    vi.spyOn(URL, 'createObjectURL').mockReturnValue('blob:mock-export')
    vi.spyOn(URL, 'revokeObjectURL').mockImplementation(() => undefined)
    renderApp('/settings')

    await screen.findByText('Backend OK')
    const goalInput = screen.getByLabelText('Đích học') as HTMLInputElement
    const defaultGoal = goalInput.value
    await user.clear(goalInput)
    await user.type(goalInput, 'Backend Engineer')
    expect(screen.getByText('Có thay đổi chưa lưu.')).toBeTruthy()

    await user.click(screen.getByRole('button', { name: 'Lưu hồ sơ' }))
    expect(screen.getByText('Đã lưu hồ sơ trên máy này.')).toBeTruthy()
    expect(JSON.parse(window.localStorage.getItem('devpath.demo.v1') ?? '{}').profile.goal).toBe(
      'Backend Engineer',
    )

    await user.click(screen.getByRole('button', { name: 'Tải JSON mẫu (demo)' }))
    expect(await screen.findByText('Đã tạo tệp devpath-demo-export.json.')).toBeTruthy()
    expect(clickSpy).toHaveBeenCalled()

    await user.click(screen.getByRole('button', { name: 'Đặt lại dữ liệu demo' }))
    expect(screen.getByText('Đã đặt lại dữ liệu demo về mặc định.')).toBeTruthy()
    await waitFor(() => {
      expect((screen.getByLabelText('Đích học') as HTMLInputElement).value).toBe(defaultGoal)
    })
    const stored = JSON.parse(window.localStorage.getItem('devpath.demo.v1') ?? '{}')
    expect(stored.profile.goal).toBe(defaultGoal)
    expect(stored.proposal).toBe('pending')
  })

  it('báo lỗi kết nối backend và thử lại được', async () => {
    fetchMock.mockImplementation(async (input: RequestInfo | URL) => {
      const url = String(input)
      if (url === '/api/health') {
        return jsonResponse({ error: { code: 'down', message: 'Down' } }, 503)
      }
      if (url === '/api/units') return jsonResponse(CATALOG_UNITS)
      return jsonResponse({}, 404)
    })
    const user = userEvent.setup()
    renderApp('/settings')

    expect(await screen.findByText('Không kết nối được backend')).toBeTruthy()

    fetchMock.mockImplementation(async (input: RequestInfo | URL) => {
      const url = String(input)
      if (url === '/api/health') return jsonResponse({ status: 'ok' })
      return jsonResponse(CATALOG_UNITS)
    })
    await user.click(screen.getByRole('button', { name: 'Thử lại' }))
    expect(await screen.findByText('Backend OK')).toBeTruthy()
  })
})
