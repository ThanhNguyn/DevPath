import type { LearningStatus, UnitDetail, UnitSummary } from '../../api/client'
import { DEMO_UNIT_PROGRESS, type DemoUnitProgress } from '../../demo/data'

export type EffectiveUnit = UnitSummary & {
  effectiveStatus: LearningStatus
  effectiveLevel: number
  effectiveObservedAt: string | null
}

export type EffectiveUnitDetail = UnitDetail & {
  effectiveStatus: LearningStatus
  effectiveLevel: number
  effectiveObservedAt: string | null
}

function demoProgressFor(unitId: string): DemoUnitProgress | undefined {
  return DEMO_UNIT_PROGRESS[unitId]
}

export function withEffectiveProgress<T extends UnitSummary>(
  unit: T,
  demoLayer: boolean,
): T & {
  effectiveStatus: LearningStatus
  effectiveLevel: number
  effectiveObservedAt: string | null
} {
  if (!demoLayer) {
    return {
      ...unit,
      effectiveStatus: unit.learning_status,
      effectiveLevel: unit.current_level,
      effectiveObservedAt: unit.last_observed_at,
    }
  }
  const demo = demoProgressFor(unit.id)
  return {
    ...unit,
    effectiveStatus: demo?.status ?? unit.learning_status,
    effectiveLevel: demo?.level ?? unit.current_level,
    effectiveObservedAt: demo?.lastObservedAt ?? unit.last_observed_at,
  }
}

export function applyDemoLayer(units: UnitSummary[], demoLayer: boolean): EffectiveUnit[] {
  return units.map((unit) => withEffectiveProgress(unit, demoLayer))
}
