import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, expect, it, vi } from 'vitest'
import { Button } from './Button'
import { Card } from './Card'
import { EmptyState } from './EmptyState'
import { ErrorState } from './ErrorState'
import { LoadingState } from './LoadingState'
import { Mark } from './Mark'

describe('EmptyState', () => {
  it('render card rỗng có doodle ẩn với trình đọc màn hình và nhãn mốc', () => {
    const { container } = render(
      <EmptyState
        title="Chưa có dữ liệu"
        description="Nội dung sẽ hiện ở đây."
        milestone="Sẽ có ở M8"
      />,
    )

    expect(container.querySelector('.card.empty-state')).toBeTruthy()
    expect(screen.getByRole('heading', { level: 2 }).textContent).toBe('Chưa có dữ liệu')
    expect(screen.getByText('Nội dung sẽ hiện ở đây.')).toBeTruthy()
    expect(screen.getByText('Sẽ có ở M8').className).toBe('badge')

    const doodles = container.querySelectorAll('.doodle')
    expect(doodles.length).toBe(1)
    expect(doodles[0].getAttribute('aria-hidden')).toBe('true')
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
  it('mặc định là nút chính kiểu pill và gọi onClick', async () => {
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

describe('Mark', () => {
  it('mặc định dùng màu vàng và đổi màu theo prop', () => {
    const { container } = render(
      <h1>
        <Mark>Today</Mark> và <Mark color="orange">Roadmap</Mark>
      </h1>,
    )

    const marks = Array.from(container.querySelectorAll('.mark')).map((el) => el.className)
    expect(marks).toEqual(['mark', 'mark mark-orange'])
  })
})

describe('Card', () => {
  it('render nội dung bên trong khối card', () => {
    const { container } = render(
      <Card>
        <p>Nội dung</p>
      </Card>,
    )

    expect(container.querySelector('.card')?.textContent).toBe('Nội dung')
  })
})
