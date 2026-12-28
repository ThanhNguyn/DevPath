import { useParams } from 'react-router-dom'
import { EmptyState } from '../components/EmptyState'
import { Mark } from '../components/Mark'
import { PageHeader } from '../components/PageHeader'

export function ProjectDetailPage() {
  const { projectId } = useParams<{ projectId: string }>()

  return (
    <>
      <PageHeader
        title={
          <>
            Project <Mark>{projectId ?? ''}</Mark>
          </>
        }
        description="Đề bài, tiêu chí đánh giá, nộp bài và vấn đáp của project."
      />
      <EmptyState
        doodle="arrow"
        title="Chi tiết project chưa có dữ liệu"
        description="Đề bài, tiêu chí và trạng thái project sẽ hiện ở đây."
        milestone="Sẽ có ở M27"
      />
    </>
  )
}
