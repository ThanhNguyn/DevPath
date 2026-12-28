import { useQuery } from '@tanstack/react-query'
import { fetchUnit, fetchUnits } from '../../api/client'

export function useUnits() {
  return useQuery({
    queryKey: ['units'],
    queryFn: () => fetchUnits(),
    retry: false,
  })
}

export function useUnit(unitId: string | undefined) {
  return useQuery({
    queryKey: ['unit', unitId],
    queryFn: () => fetchUnit(unitId ?? ''),
    enabled: Boolean(unitId),
    retry: false,
  })
}
