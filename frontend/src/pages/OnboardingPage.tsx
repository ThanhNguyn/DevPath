import { EmptyState } from '../components/EmptyState'
import { Mark } from '../components/Mark'
import { PageHeader } from '../components/PageHeader'

export function OnboardingPage() {
  return (
    <main className="app-main onboarding-main">
      <PageHeader
        title={<Mark>Onboarding</Mark>}
        description="Thiết lập đích học, tự khai ngắn và chẩn đoán đầu vào."
      />
      <EmptyState
        doodle="arrow"
        title="Onboarding sẽ có ở M19"
        description="Các bước xác nhận đích, stack, GitHub và chẩn đoán sẽ nằm ở đây."
        milestone="Sẽ có ở M19"
      />
    </main>
  )
}
