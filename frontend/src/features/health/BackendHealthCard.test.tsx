import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { act, render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { BackendHealthCard } from './BackendHealthCard'

function renderCard() {
  const queryClient = new QueryClient({
    defaultOptions: { queries: { retry: false } },
  })
  return render(
    <QueryClientProvider client={queryClient}>
      <BackendHealthCard />
    </QueryClientProvider>,
  )
}

function deferred<T>() {
  let resolve!: (value: T) => void
  const promise = new Promise<T>((res) => {
    resolve = res
  })
  return { promise, resolve }
}

function okResponse(): Response {
  return { ok: true, json: async () => ({ status: 'ok' }) } as unknown as Response
}

function failedResponse(): Response {
  return { ok: false, status: 503, json: async () => ({}) } as unknown as Response
}

afterEach(() => {
  vi.unstubAllGlobals()
})

describe('BackendHealthCard', () => {
  it('hiển thị LoadingState rồi Backend OK khi /api/health thành công', async () => {
    const request = deferred<Response>()
    const fetchMock = vi.fn(
      (_input: RequestInfo | URL, _init?: RequestInit): Promise<Response> => request.promise,
    )
    vi.stubGlobal('fetch', fetchMock)

    renderCard()
    expect(screen.getByRole('status').textContent).toContain('Đang kiểm tra kết nối backend…')
    expect(screen.queryByText('Backend OK')).toBeNull()

    await act(async () => {
      request.resolve(okResponse())
    })

    expect(await screen.findByText('Backend OK')).toBeTruthy()
    expect(fetchMock.mock.calls[0]?.[0]).toBe('/api/health')
    expect(fetchMock.mock.calls[0]?.[1]?.signal).toBeTruthy()
  })

  it('hiển thị lỗi, khoá nút khi đang thử lại và thành công sau khi thử lại', async () => {
    const retry = deferred<Response>()
    const fetchMock = vi
      .fn()
      .mockResolvedValueOnce(failedResponse())
      .mockImplementationOnce(() => retry.promise)
    vi.stubGlobal('fetch', fetchMock)
    const user = userEvent.setup()

    renderCard()
    expect(await screen.findByText('Không kết nối được backend')).toBeTruthy()
    expect(screen.getByRole('button', { name: 'Thử lại' })).toBeTruthy()

    await user.click(screen.getByRole('button', { name: 'Thử lại' }))

    const retryingButton = screen.getByRole('button', {
      name: 'Đang thử lại…',
    }) as HTMLButtonElement
    expect(retryingButton.disabled).toBe(true)

    await user.click(retryingButton)
    expect(fetchMock).toHaveBeenCalledTimes(2)

    await act(async () => {
      retry.resolve(okResponse())
    })

    expect(await screen.findByText('Backend OK')).toBeTruthy()
    expect(fetchMock).toHaveBeenCalledTimes(2)
  })

  it('coi lỗi mạng là không kết nối được backend', async () => {
    vi.stubGlobal('fetch', vi.fn().mockRejectedValue(new Error('network down')))

    renderCard()

    expect(await screen.findByText('Không kết nối được backend')).toBeTruthy()
    expect(screen.getByRole('button', { name: 'Thử lại' })).toBeTruthy()
  })

  it('coi response 200 nhưng payload lạ là không kết nối được backend', async () => {
    vi.stubGlobal(
      'fetch',
      vi.fn().mockResolvedValue({ ok: true, json: async () => ({ status: 'starting' }) }),
    )

    renderCard()

    expect(await screen.findByText('Không kết nối được backend')).toBeTruthy()
  })
})
