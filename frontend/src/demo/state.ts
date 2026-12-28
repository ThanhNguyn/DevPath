import {
  DEMO_PROFILE,
  INITIAL_DEBTS,
  type DebtItem,
} from './data'
import type { CriterionResult } from './session'

export type SessionStep = 'probe' | 'learn' | 'prove' | 'commit'

export const SESSION_STEPS: { id: SessionStep; index: string; label: string }[] = [
  { id: 'probe', index: '01', label: 'Probe' },
  { id: 'learn', index: '02', label: 'Learn' },
  { id: 'prove', index: '03', label: 'Prove' },
  { id: 'commit', index: '04', label: 'Commit' },
]

export type SessionDraft = {
  step: SessionStep
  maxStepIndex: number
  probeChoice: string | null
  probeChecked: boolean
  notes: string
  learnDone: boolean
  proveCode: string
  proveAttempts: number
  proveOutcome: 'idle' | 'pass' | 'fail'
  criteria: CriterionResult[]
  blockerHandled: 'none' | 'detour' | 'debt'
  detourDone: boolean
  committed: boolean
  committedLevel: number
  committedAt: string | null
  savedAt: string | null
}

export type ProjectSubmission = {
  repoUrl: string
  commitRef: string
  liveUrl: string
  submittedAt: string
}

export type ProjectProgress = {
  submission: ProjectSubmission | null
  answers: Record<string, string>
  interviewOutcome: 'none' | 'passed' | 'needs_work'
  interviewCheckedAt: string | null
}

export type WarmupState = {
  selected: string | null
  checked: boolean
  skipped: boolean
  addedToDebt: boolean
}

export type DemoState = {
  demoLayer: boolean
  warmup: WarmupState
  debts: DebtItem[]
  sessions: Record<string, SessionDraft>
  projects: Record<string, ProjectProgress>
  proposal: 'pending' | 'accepted' | 'rejected'
  profile: { goal: string; stack: string }
}

export function defaultSessionDraft(): SessionDraft {
  return {
    step: 'probe',
    maxStepIndex: 0,
    probeChoice: null,
    probeChecked: false,
    notes: '',
    learnDone: false,
    proveCode: '',
    proveAttempts: 0,
    proveOutcome: 'idle',
    criteria: [],
    blockerHandled: 'none',
    detourDone: false,
    committed: false,
    committedLevel: 0,
    committedAt: null,
    savedAt: null,
  }
}

export function defaultProjectProgress(): ProjectProgress {
  return {
    submission: null,
    answers: {},
    interviewOutcome: 'none',
    interviewCheckedAt: null,
  }
}

export function defaultState(): DemoState {
  return {
    demoLayer: true,
    warmup: { selected: null, checked: false, skipped: false, addedToDebt: false },
    debts: INITIAL_DEBTS.map((item) => ({ ...item })),
    sessions: {},
    projects: {},
    proposal: 'pending',
    profile: { goal: DEMO_PROFILE.goal, stack: DEMO_PROFILE.stack },
  }
}

export const STORAGE_KEY = 'devpath.demo.v1'

export function mergeState(raw: Partial<DemoState> | null | undefined): DemoState {
  const base = defaultState()
  if (!raw || typeof raw !== 'object') return base
  const warmup = raw.warmup && typeof raw.warmup === 'object' ? raw.warmup : base.warmup
  const profile: Partial<DemoState['profile']> =
    raw.profile && typeof raw.profile === 'object' ? raw.profile : {}
  return {
    demoLayer: typeof raw.demoLayer === 'boolean' ? raw.demoLayer : base.demoLayer,
    warmup: {
      selected: typeof warmup.selected === 'string' ? warmup.selected : null,
      checked: Boolean(warmup.checked),
      skipped: Boolean(warmup.skipped),
      addedToDebt: Boolean(warmup.addedToDebt),
    },
    debts: Array.isArray(raw.debts) ? raw.debts : base.debts,
    sessions: raw.sessions && typeof raw.sessions === 'object' ? raw.sessions : {},
    projects: raw.projects && typeof raw.projects === 'object' ? raw.projects : {},
    proposal:
      raw.proposal === 'accepted' || raw.proposal === 'rejected' || raw.proposal === 'pending'
        ? raw.proposal
        : 'pending',
    profile: {
      goal: typeof profile.goal === 'string' ? profile.goal : base.profile.goal,
      stack: typeof profile.stack === 'string' ? profile.stack : base.profile.stack,
    },
  }
}

export function loadState(): DemoState {
  if (typeof window === 'undefined') return defaultState()
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY)
    if (!raw) return defaultState()
    return mergeState(JSON.parse(raw) as Partial<DemoState>)
  } catch {
    return defaultState()
  }
}
