import { useParams } from 'react-router-dom'
import { EmptyState } from '../components/EmptyState'
import { Mark } from '../components/Mark'
import { PageHeader } from '../components/PageHeader'

export function SessionPage() {
  const { unitId } = useParams<{ unitId: string }>()

  return (
    <>
      <PageHeader
        title={
          <>
            Session · <Mark>{unitId ?? ''}</Mark>
          </>
        }
        description="Phiên học 4 bước: Probe → Learn → Prove → Commit."
      />
      <EmptyState
        doodle="check"
        title="Session chưa được dựng"
        description="Bạn sẽ học theo 4 bước, làm dở thì lưu nháp và quay lại tiếp được."
        milestone="Sẽ có ở M4–M6"
      />
    </>
  )
}
