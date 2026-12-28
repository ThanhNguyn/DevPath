import { EmptyState } from '../components/EmptyState'
import { Mark } from '../components/Mark'
import { PageHeader } from '../components/PageHeader'

export function RoadmapPage() {
  return (
    <>
      <PageHeader
        title={<Mark>Roadmap</Mark>}
        description="Cửa sổ unit đang học và backlog, kèm trạng thái từng unit."
      />
      <EmptyState
        doodle="spark"
        title="Roadmap chưa có dữ liệu"
        description="Cửa sổ 10–15 unit theo module và trạng thái từng unit sẽ hiện ở đây."
        milestone="Sẽ có ở M8"
      />
    </>
  )
}
