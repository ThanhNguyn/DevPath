import { EmptyState } from '../components/EmptyState'
import { Mark } from '../components/Mark'
import { PageHeader } from '../components/PageHeader'

export function TodayPage() {
  return (
    <>
      <PageHeader
        title={<Mark>Today</Mark>}
        description="Mỗi lần mở app, bạn sẽ thấy đúng một việc chính nên làm."
      />
      <EmptyState
        doodle="spark"
        title="Chưa có việc cho hôm nay"
        description="Việc chính, lý do gợi ý và danh sách nợ kiến thức sẽ hiện ở đây."
        milestone="Sẽ có ở M7"
      />
    </>
  )
}
