import { EmptyState } from '../components/EmptyState'
import { PageHeader } from '../components/PageHeader'

export function ProjectsPage() {
  return (
    <>
      <PageHeader
        title="Projects"
        description="Các cổng project theo module và trạng thái mở khoá."
      />
      <EmptyState
        doodle="check"
        title="Chưa có project"
        description="Danh sách cổng project theo module sẽ hiện ở đây."
        milestone="Sẽ có ở M27"
      />
    </>
  )
}
