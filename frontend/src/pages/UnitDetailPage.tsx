import { useParams } from 'react-router-dom'
import { EmptyState } from '../components/EmptyState'
import { Mark } from '../components/Mark'
import { PageHeader } from '../components/PageHeader'

export function UnitDetailPage() {
  const { unitId } = useParams<{ unitId: string }>()

  return (
    <>
      <PageHeader
        title={
          <>
            Unit <Mark>{unitId ?? ''}</Mark>
          </>
        }
        description="Tiên quyết, bậc đích, bằng chứng và lịch sử thử của unit."
      />
      <EmptyState
        doodle="star"
        title="Chi tiết unit chưa có dữ liệu"
        description="Bằng chứng, ngày quan sát và lịch sử thử của unit sẽ hiện ở đây."
        milestone="Sẽ có ở M8"
      />
    </>
  )
}
