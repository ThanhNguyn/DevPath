import { createContext, useContext } from 'react'
import type { DebtItem } from './data'
import type {
  DemoState,
  ProjectProgress,
  SessionDraft,
} from './state'

export {
  SESSION_STEPS,
  STORAGE_KEY,
  defaultProjectProgress,
  defaultSessionDraft,
  defaultState,
  loadState,
  mergeState,
} from './state'
export type {
  DemoState,
  ProjectProgress,
  ProjectSubmission,
  SessionDraft,
  SessionStep,
  WarmupState,
} from './state'

export type DemoContextValue = {
  state: DemoState
  setDemoLayer: (on: boolean) => void
  selectWarmup: (optionId: string) => void
  checkWarmup: () => void
  skipWarmup: () => void
  resetWarmup: () => void
  addWarmupDebt: () => void
  addDebt: (debt: Omit<DebtItem, 'createdAt'>) => void
  resolveDebt: (id: string) => void
  getSession: (unitId: string) => SessionDraft
  updateSession: (unitId: string, patch: Partial<SessionDraft>) => void
  getProject: (projectId: string) => ProjectProgress
  updateProject: (projectId: string, patch: Partial<ProjectProgress>) => void
  setProposal: (decision: DemoState['proposal']) => void
  saveProfile: (profile: { goal: string; stack: string }) => void
  clearDemoData: () => void
}

export const DemoContext = createContext<DemoContextValue | null>(null)

export function useDemo(): DemoContextValue {
  const value = useContext(DemoContext)
  if (!value) throw new Error('useDemo phải nằm trong DemoProvider')
  return value
}
