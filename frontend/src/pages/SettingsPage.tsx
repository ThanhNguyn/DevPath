import { Card } from '../components/Card'
import { Mark } from '../components/Mark'
import { PageHeader } from '../components/PageHeader'
import { BackendHealthCard } from '../features/health/BackendHealthCard'

export function SettingsPage() {
  return (
    <>
      <PageHeader
        title={<Mark>Settings</Mark>}
        description="Hồ sơ học, GitHub, xuất dữ liệu và kiểm tra kết nối backend."
      />
      <div className="card-stack">
        <BackendHealthCard />
        <Card>
          <h2 className="card-title">Các mục cài đặt khác</h2>
          <div className="card-body card-body-stack">
            <p className="empty-state-text">
              Hồ sơ đích/stack, repo GitHub và nút xuất dữ liệu sẽ nằm ở đây.
            </p>
            <span className="badge">Sẽ có ở M33</span>
          </div>
        </Card>
      </div>
    </>
  )
}
