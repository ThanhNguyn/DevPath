import {
  useCallback,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from 'react'
import type { DebtItem } from './data'
import {
  DemoContext,
  type DemoContextValue,
} from './context'
import {
  STORAGE_KEY,
  defaultProjectProgress,
  defaultSessionDraft,
  defaultState,
  loadState,
  type DemoState,
  type ProjectProgress,
  type SessionDraft,
} from './state'

export function DemoProvider({ children }: { children: ReactNode }) {
  const [state, setState] = useState<DemoState>(loadState)

  useEffect(() => {
    try {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(state))
    } catch {
      // Bỏ qua khi trình duyệt chặn localStorage (chế độ riêng tư).
    }
  }, [state])

  const setDemoLayer = useCallback((on: boolean) => {
    setState((prev) => ({ ...prev, demoLayer: on }))
  }, [])

  const selectWarmup = useCallback((optionId: string) => {
    setState((prev) => ({
      ...prev,
      warmup: { ...prev.warmup, selected: optionId, checked: false },
    }))
  }, [])

  const checkWarmup = useCallback(() => {
    setState((prev) => ({ ...prev, warmup: { ...prev.warmup, checked: true } }))
  }, [])

  const skipWarmup = useCallback(() => {
    setState((prev) => ({
      ...prev,
      warmup: { ...prev.warmup, skipped: true, checked: false, selected: null },
    }))
  }, [])

  const resetWarmup = useCallback(() => {
    setState((prev) => ({
      ...prev,
      warmup: { selected: null, checked: false, skipped: false, addedToDebt: false },
    }))
  }, [])

  const addWarmupDebt = useCallback(() => {
    setState((prev) => {
      const debtId = 'debt-warmup-continue'
      if (prev.debts.some((item) => item.id === debtId)) {
        return { ...prev, warmup: { ...prev.warmup, addedToDebt: true } }
      }
      const debt: DebtItem = {
        id: debtId,
        unitId: 'py-control-flow',
        title: 'Ôn continue/break trong vòng lặp',
        note: 'Ghi từ warm-up hôm nay — không chặn việc chính.',
        blocker: false,
        createdAt: new Date().toISOString().slice(0, 10),
      }
      return {
        ...prev,
        debts: [...prev.debts, debt],
        warmup: { ...prev.warmup, addedToDebt: true },
      }
    })
  }, [])

  const addDebt = useCallback((debt: Omit<DebtItem, 'createdAt'>) => {
    setState((prev) => {
      if (prev.debts.some((item) => item.id === debt.id)) return prev
      return {
        ...prev,
        debts: [
          ...prev.debts,
          { ...debt, createdAt: new Date().toISOString().slice(0, 10) },
        ],
      }
    })
  }, [])

  const resolveDebt = useCallback((id: string) => {
    setState((prev) => ({
      ...prev,
      debts: prev.debts.filter((item) => item.id !== id),
    }))
  }, [])

  const getSession = useCallback(
    (unitId: string): SessionDraft => state.sessions[unitId] ?? defaultSessionDraft(),
    [state.sessions],
  )

  const updateSession = useCallback((unitId: string, patch: Partial<SessionDraft>) => {
    setState((prev) => {
      const current = prev.sessions[unitId] ?? defaultSessionDraft()
      return {
        ...prev,
        sessions: {
          ...prev.sessions,
          [unitId]: { ...current, ...patch, savedAt: new Date().toISOString() },
        },
      }
    })
  }, [])

  const getProject = useCallback(
    (projectId: string): ProjectProgress => state.projects[projectId] ?? defaultProjectProgress(),
    [state.projects],
  )

  const updateProject = useCallback((projectId: string, patch: Partial<ProjectProgress>) => {
    setState((prev) => {
      const current = prev.projects[projectId] ?? defaultProjectProgress()
      return {
        ...prev,
        projects: {
          ...prev.projects,
          [projectId]: { ...current, ...patch },
        },
      }
    })
  }, [])

  const setProposal = useCallback((decision: DemoState['proposal']) => {
    setState((prev) => ({ ...prev, proposal: decision }))
  }, [])

  const saveProfile = useCallback((profile: { goal: string; stack: string }) => {
    setState((prev) => ({ ...prev, profile }))
  }, [])

  const clearDemoData = useCallback(() => {
    setState(defaultState())
  }, [])

  const value = useMemo<DemoContextValue>(
    () => ({
      state,
      setDemoLayer,
      selectWarmup,
      checkWarmup,
      skipWarmup,
      resetWarmup,
      addWarmupDebt,
      addDebt,
      resolveDebt,
      getSession,
      updateSession,
      getProject,
      updateProject,
      setProposal,
      saveProfile,
      clearDemoData,
    }),
    [
      state,
      setDemoLayer,
      selectWarmup,
      checkWarmup,
      skipWarmup,
      resetWarmup,
      addWarmupDebt,
      addDebt,
      resolveDebt,
      getSession,
      updateSession,
      getProject,
      updateProject,
      setProposal,
      saveProfile,
      clearDemoData,
    ],
  )

  return <DemoContext.Provider value={value}>{children}</DemoContext.Provider>
}
