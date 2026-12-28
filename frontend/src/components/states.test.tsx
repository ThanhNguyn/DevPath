import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, expect, it, vi } from 'vitest'
import { BlockerDialog } from './BlockerDialog'
import { Button } from './Button'
import { DemoChip } from './DemoChip'
import { DemoLayerToggle } from './DemoLayerToggle'
import { EmptyState } from './EmptyState'
import { ErrorState } from './ErrorState'
import { EvidenceRuler } from './EvidenceRuler'
import { LoadingState } from './LoadingState'
import { StatusChip } from './StatusChip'

describe('EmptyState', () => {
  it('hiển thị nhãn, tiêu đề, mô tả và hành động', () => {
    const { container } = render(
      <EmptyState
        title="Chưa có dữ liệu"
        description="Nội dung sẽ hiện ở đây."
        label="Dữ liệu demo"
        actions={<button type="button">Làm mới</button>}
      />,
    )

    expect(container.querySelector('.empty-state')).toBeTruthy()
    expect(screen.getByRole('heading', { level: 2 }).textContent).toBe('Chưa có dữ liệu')
    expect(screen.getByText('Nội dung sẽ hiện ở đây.')).toBeTruthy()
    expect(screen.getByText('Dữ liệu demo').className).toBe('badge')
    expect(screen.getByRole('button', { name: 'Làm mới' })).toBeTruthy()
  })

  it('đổi cấp tiêu đề khi titleAs là h1', () => {
    render(<EmptyState title="Không tìm thấy" description="Mô tả." titleAs="h1" />)
    expect(screen.getByRole('heading', { level: 1 }).textContent).toBe('Không tìm thấy')
  })
})

describe('LoadingState', () => {
  it('hiển thị mô tả bước đang làm kèm chỉ báo nhỏ', () => {
    const { container } = render(<LoadingState message="Đang kiểm tra kết nối backend…" />)

    const status = screen.getByRole('status')
    expect(status.textContent).toContain('Đang kiểm tra kết nối backend…')
    expect(container.querySelectorAll('.loading-dots span').length).toBe(3)
  })
})

describe('ErrorState', () => {
  it('hiển thị lỗi và gọi onRetry khi bấm "Thử lại"', async () => {
    const user = userEvent.setup()
    const onRetry = vi.fn()
    render(
      <ErrorState
        title="Không kết nối được backend"
        description="Kiểm tra backend rồi thử lại."
        onRetry={onRetry}
      />,
    )

    expect(screen.getByText('Không kết nối được backend').className).toBe('error-title')
    expect(screen.getByText('Kiểm tra backend rồi thử lại.')).toBeTruthy()

    const button = screen.getByRole('button', { name: 'Thử lại' }) as HTMLButtonElement
    expect(button.disabled).toBe(false)
    await user.click(button)
    expect(onRetry).toHaveBeenCalledTimes(1)
  })

  it('khoá nút và đổi chữ khi đang thử lại', async () => {
    const user = userEvent.setup()
    const onRetry = vi.fn()
    render(
      <ErrorState
        title="Không kết nối được backend"
        description="Kiểm tra backend rồi thử lại."
        retrying
        onRetry={onRetry}
      />,
    )

    const button = screen.getByRole('button', {
      name: 'Đang thử lại…',
    }) as HTMLButtonElement
    expect(button.disabled).toBe(true)
    await user.click(button)
    expect(onRetry).not.toHaveBeenCalled()
  })
})

describe('Button', () => {
  it('mặc định là nút chính và gọi onClick', async () => {
    const user = userEvent.setup()
    const onClick = vi.fn()
    render(<Button onClick={onClick}>Lưu</Button>)

    const button = screen.getByRole('button', { name: 'Lưu' })
    expect(button.className).toBe('btn btn-primary')
    expect(button.getAttribute('type')).toBe('button')
    await user.click(button)
    expect(onClick).toHaveBeenCalledTimes(1)
  })

  it('hỗ trợ nút phụ và trạng thái disabled', async () => {
    const user = userEvent.setup()
    const onClick = vi.fn()
    render(
      <Button variant="secondary" disabled onClick={onClick}>
        Huỷ
      </Button>,
    )

    const button = screen.getByRole('button', { name: 'Huỷ' }) as HTMLButtonElement
    expect(button.className).toBe('btn btn-secondary')
    expect(button.disabled).toBe(true)
    await user.click(button)
    expect(onClick).not.toHaveBeenCalled()
  })
})

describe('EvidenceRuler', () => {
  it('tô đúng số bậc đã đạt và đánh dấu bậc đích', () => {
    const { container } = render(
      <EvidenceRuler level={1} target={2} size="lg" showText />,
    )
    const pips = Array.from(container.querySelectorAll('.ruler-pip'))
    expect(pips.length).toBe(3)
    expect(pips[0].classList.contains('is-on')).toBe(true)
    expect(pips[1].classList.contains('is-on')).toBe(false)
    expect(pips[1].classList.contains('is-target')).toBe(true)
    expect(screen.getByText('Bậc 1/3 · Giải thích')).toBeTruthy()
    expect(
      screen.getByText('Bằng chứng bậc 1 trên 3, Giải thích, đích bậc 2 Tái tạo'),
    ).toBeTruthy()
  })

  it('hiển thị trạng thái chưa có bằng chứng ở bậc 0', () => {
    render(<EvidenceRuler level={0} target={1} showText />)
    expect(screen.getByText('Chưa có bằng chứng')).toBeTruthy()
  })
})

describe('StatusChip và DemoChip', () => {
  it('gắn nhãn trạng thái học bằng tiếng Việt và data-status', () => {
    const { container } = render(<StatusChip status="in_progress" />)
    expect(screen.getByText('Đang học')).toBeTruthy()
    expect(container.querySelector('.status-chip')?.getAttribute('data-status')).toBe(
      'in_progress',
    )
  })

  it('DemoChip mặc định ghi Dữ liệu demo', () => {
    render(<DemoChip />)
    expect(screen.getByText('Dữ liệu demo').className).toBe('demo-chip')
  })
})

describe('DemoLayerToggle', () => {
  it('gọi onChange với trạng thái mới khi bấm nhãn', async () => {
    const user = userEvent.setup()
    const onChange = vi.fn()
    render(<DemoLayerToggle checked onChange={onChange} />)

    const checkbox = screen.getByRole('checkbox', {
      name: /Lớp minh hoạ demo/,
    }) as HTMLInputElement
    expect(checkbox.checked).toBe(true)
    await user.click(checkbox)
    expect(onChange).toHaveBeenCalledWith(false)
  })
})

describe('BlockerDialog', () => {
  it('focus nút đầu tiên, đóng bằng Escape và gọi đúng lựa chọn', async () => {
    const user = userEvent.setup()
    const onDetour = vi.fn()
    const onDebt = vi.fn()
    const onClose = vi.fn()
    render(
      <BlockerDialog
        exhausted
        onDetour={onDetour}
        onDebt={onDebt}
        onClose={onClose}
      />,
    )

    const dialog = screen.getByRole('dialog', { name: 'Bạn đã dùng hết 2 lần thử' })
    expect(dialog.getAttribute('aria-modal')).toBe('true')
    const detour = screen.getByRole('button', { name: 'Học bổ sung (1 micro-task)' })
    expect(document.activeElement).toBe(detour)

    await user.click(screen.getByRole('button', { name: 'Ghi nợ, tiếp tục' }))
    expect(onDebt).toHaveBeenCalledTimes(1)

    await user.keyboard('{Escape}')
    expect(onClose).toHaveBeenCalledTimes(1)
  })
})
