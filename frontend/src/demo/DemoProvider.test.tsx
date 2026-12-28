import { act, renderHook } from '@testing-library/react'
import { describe, expect, it } from 'vitest'
import { DemoProvider } from './DemoProvider'
import { STORAGE_KEY, useDemo } from './context'
import { DEMO_PROFILE, INITIAL_DEBTS } from './data'

function renderDemo() {
  return renderHook(() => useDemo(), { wrapper: DemoProvider })
}

describe('DemoProvider', () => {
  it('khởi tạo trạng thái mặc định với lớp demo bật và nợ ban đầu', () => {
    const { result } = renderDemo()
    expect(result.current.state.demoLayer).toBe(true)
    expect(result.current.state.debts).toEqual(INITIAL_DEBTS)
    expect(result.current.state.proposal).toBe('pending')
    expect(result.current.state.profile).toEqual({
      goal: DEMO_PROFILE.goal,
      stack: DEMO_PROFILE.stack,
    })
    expect(result.current.getSession('py-functions').step).toBe('probe')
    expect(result.current.getProject('cli-expense-tracker').submission).toBeNull()
  })

  it('lưu lớp demo vào localStorage và khôi phục khi mở lại', () => {
    const first = renderDemo()
    act(() => first.result.current.setDemoLayer(false))
    expect(first.result.current.state.demoLayer).toBe(false)
    expect(JSON.parse(window.localStorage.getItem(STORAGE_KEY) ?? '{}').demoLayer).toBe(false)

    first.unmount()
    const second = renderDemo()
    expect(second.result.current.state.demoLayer).toBe(false)
  })

  it('ghi nợ warm-up một lần duy nhất và không nhân đôi khi bấm lại', () => {
    const { result } = renderDemo()
    expect(result.current.state.debts.length).toBe(INITIAL_DEBTS.length)

    act(() => result.current.addWarmupDebt())
    expect(result.current.state.debts.length).toBe(INITIAL_DEBTS.length + 1)
    expect(result.current.state.warmup.addedToDebt).toBe(true)

    act(() => result.current.resetWarmup())
    expect(result.current.state.warmup.addedToDebt).toBe(false)

    act(() => result.current.addWarmupDebt())
    expect(result.current.state.debts.length).toBe(INITIAL_DEBTS.length + 1)
    expect(result.current.state.warmup.addedToDebt).toBe(true)
  })

  it('thêm và giải quyết nợ không trùng id', () => {
    const { result } = renderDemo()
    const debt = {
      id: 'debt-test',
      unitId: 'py-functions',
      title: 'Nợ thử',
      note: 'Ghi chú',
      blocker: false,
    }
    act(() => result.current.addDebt(debt))
    act(() => result.current.addDebt(debt))
    expect(result.current.state.debts.filter((item) => item.id === 'debt-test').length).toBe(1)
    expect(result.current.state.debts.find((item) => item.id === 'debt-test')?.createdAt).toMatch(
      /^\d{4}-\d{2}-\d{2}$/,
    )

    act(() => result.current.resolveDebt('debt-test'))
    expect(result.current.state.debts.some((item) => item.id === 'debt-test')).toBe(false)
  })

  it('cập nhật nháp Session theo patch và đánh dấu savedAt', () => {
    const { result } = renderDemo()
    act(() => result.current.updateSession('py-functions', { probeChoice: 'b' }))
    const draft = result.current.getSession('py-functions')
    expect(draft.probeChoice).toBe('b')
    expect(draft.step).toBe('probe')
    expect(draft.savedAt).not.toBeNull()

    act(() =>
      result.current.updateSession('py-functions', {
        step: 'commit',
        committed: true,
        committedLevel: 2,
        committedAt: '2026-12-28T10:00:00.000Z',
      }),
    )
    const committed = result.current.getSession('py-functions')
    expect(committed.committed).toBe(true)
    expect(committed.committedLevel).toBe(2)
    expect(committed.probeChoice).toBe('b')
  })

  it('cập nhật tiến độ project, đề xuất, hồ sơ và đặt lại toàn bộ', () => {
    const { result } = renderDemo()
    act(() =>
      result.current.updateProject('cli-expense-tracker', {
        submission: {
          repoUrl: 'https://github.com/ban/cli-expense-tracker',
          commitRef: 'main',
          liveUrl: '',
          submittedAt: '2026-12-28T10:00:00.000Z',
        },
      }),
    )
    act(() =>
      result.current.updateProject('cli-expense-tracker', {
        interviewOutcome: 'passed',
        interviewCheckedAt: '2026-12-28T10:05:00.000Z',
      }),
    )
    const project = result.current.getProject('cli-expense-tracker')
    expect(project.submission?.commitRef).toBe('main')
    expect(project.interviewOutcome).toBe('passed')

    act(() => result.current.setProposal('accepted'))
    expect(result.current.state.proposal).toBe('accepted')

    act(() => result.current.saveProfile({ goal: 'Backend', stack: 'FastAPI' }))
    expect(result.current.state.profile).toEqual({ goal: 'Backend', stack: 'FastAPI' })

    act(() => result.current.clearDemoData())
    expect(result.current.state.proposal).toBe('pending')
    expect(result.current.getProject('cli-expense-tracker').submission).toBeNull()
    expect(result.current.state.profile.goal).toBe(DEMO_PROFILE.goal)
    expect(result.current.state.debts).toEqual(INITIAL_DEBTS)
  })
})
