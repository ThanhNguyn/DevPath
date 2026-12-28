import { describe, expect, it } from 'vitest'
import { CATALOG_UNITS } from '../test/catalogFixture'
import { applyDemoLayer, withEffectiveProgress } from '../features/units/effective'
import { clampLevel, formatDate, levelName } from '../lib/status'
import { DEMO_PROJECTS, MIN_INTERVIEW_ANSWER, deriveProjectStatus, findDemoProject } from './projects'
import { MAX_PROVE_ATTEMPTS, evaluateProveCode } from './session'
import { defaultState, mergeState } from './state'

describe('evaluateProveCode', () => {
  it('đạt cả 3 tiêu chí với lời giải đủ def, return, prefix và join', () => {
    const code = `def format_items(items, prefix=""):
    body = ", ".join(str(item) for item in items)
    return f"{prefix}: {body}" if prefix else body`

    const results = evaluateProveCode(code)
    expect(results.length).toBe(3)
    expect(results.every((item) => item.passed)).toBe(true)
  })

  it('chỉ ra tiêu chí chưa đạt khi thiếu prefix hoặc return', () => {
    const results = evaluateProveCode('def f():\n    pass')
    expect(results.map((item) => item.passed)).toEqual([false, false, false])
    expect(results[0].evidence).toContain('return')
    expect(results[2].evidence).toContain('prefix')
  })

  it('chấp nhận vòng for thay cho join', () => {
    const code = `def format_items(items, prefix=""):
    out = ""
    for item in items:
        out += str(item)
    return prefix + out`
    expect(evaluateProveCode(code).every((item) => item.passed)).toBe(true)
  })

  it('trần thử Prove là 2 lần', () => {
    expect(MAX_PROVE_ATTEMPTS).toBe(2)
  })
})

describe('deriveProjectStatus', () => {
  const openProject = DEMO_PROJECTS[0]
  const lockedProject = findDemoProject('fastapi-notes-api')!

  it('project mở đi từ Đang làm đến Chờ vấn đáp, Cần bổ sung, Đạt', () => {
    expect(deriveProjectStatus(openProject, false, 'none')).toBe('in_progress')
    expect(deriveProjectStatus(openProject, true, 'none')).toBe('submitted')
    expect(deriveProjectStatus(openProject, true, 'needs_work')).toBe('needs_work')
    expect(deriveProjectStatus(openProject, true, 'passed')).toBe('passed')
  })

  it('project khoá luôn ở trạng thái Chờ mở', () => {
    expect(lockedProject.openState).toBe('locked')
    expect(deriveProjectStatus(lockedProject, true, 'passed')).toBe('locked')
  })

  it('ngưỡng trả lời vấn đáp tối thiểu là 15 ký tự', () => {
    expect(MIN_INTERVIEW_ANSWER).toBe(15)
  })
})

describe('lớp minh hoạ demo và dữ liệu backend', () => {
  it('bật lớp demo thì phủ trạng thái minh hoạ lên unit thật', () => {
    const functions = CATALOG_UNITS.find((unit) => unit.id === 'py-functions')!
    const effective = withEffectiveProgress(functions, true)
    expect(effective.effectiveStatus).toBe('in_progress')
    expect(effective.effectiveLevel).toBe(1)
    expect(effective.effectiveObservedAt).toBe('2026-12-27')
  })

  it('tắt lớp demo thì trả đúng dữ liệu backend (chưa học, bậc 0)', () => {
    const effective = applyDemoLayer(CATALOG_UNITS, false)
    expect(effective.length).toBe(15)
    expect(
      effective.every((unit) => unit.effectiveStatus === 'not_started' && unit.effectiveLevel === 0),
    ).toBe(true)
    expect(effective.every((unit) => unit.effectiveObservedAt === null)).toBe(true)
  })

  it('bật lớp demo áp cho các unit có trong bảng minh hoạ', () => {
    const effective = applyDemoLayer(CATALOG_UNITS, true)
    const byId = new Map(effective.map((unit) => [unit.id, unit]))
    expect(byId.get('py-syntax')?.effectiveLevel).toBe(2)
    expect(byId.get('py-files-json')?.effectiveStatus).toBe('debt')
    expect(byId.get('py-debugging')?.effectiveStatus).toBe('not_started')
  })
})

describe('mergeState', () => {
  it('trả về mặc định khi đầu vào rỗng hoặc hỏng', () => {
    const base = defaultState()
    expect(mergeState(null)).toEqual(base)
    expect(mergeState({ demoLayer: 'yes' as unknown as boolean }).demoLayer).toBe(true)
  })

  it('giữ dữ liệu hợp lệ và bù phần thiếu', () => {
    const merged = mergeState({
      demoLayer: false,
      proposal: 'accepted',
      debts: [],
      profile: { goal: 'Backend', stack: 123 as unknown as string },
      sessions: {},
    })
    expect(merged.demoLayer).toBe(false)
    expect(merged.proposal).toBe('accepted')
    expect(merged.debts).toEqual([])
    expect(merged.profile.goal).toBe('Backend')
    expect(merged.profile.stack).toBe(defaultState().profile.stack)
    expect(merged.warmup).toEqual({
      selected: null,
      checked: false,
      skipped: false,
      addedToDebt: false,
    })
  })
})

describe('tiện ích trạng thái', () => {
  it('kẹp bậc 0–3 và đặt tên bậc', () => {
    expect(clampLevel(-2)).toBe(0)
    expect(clampLevel(2.4)).toBe(2)
    expect(clampLevel(9)).toBe(3)
    expect(levelName(1)).toBe('Giải thích')
    expect(levelName(3)).toBe('Chẩn đoán')
  })

  it('định dạng ngày ISO dạng dd.mm.yyyy', () => {
    expect(formatDate('2026-12-27')).toBe('27.12.2026')
    expect(formatDate('2026-12-27T10:30:00')).toBe('27.12.2026')
    expect(formatDate(null)).toBe('—')
    expect(formatDate('không phải ngày')).toBe('—')
  })
})
