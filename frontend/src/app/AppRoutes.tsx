import { Route, Routes } from 'react-router-dom'
import { DemoProvider } from '../demo/DemoProvider'
import { AppLayout } from './AppLayout'
import { NotFoundPage } from '../pages/NotFoundPage'
import { OnboardingPage } from '../pages/OnboardingPage'
import { ProjectDetailPage } from '../pages/ProjectDetailPage'
import { ProjectsPage } from '../pages/ProjectsPage'
import { RoadmapPage } from '../pages/RoadmapPage'
import { SessionPage } from '../pages/SessionPage'
import { SettingsPage } from '../pages/SettingsPage'
import { TodayPage } from '../pages/TodayPage'
import { UnitDetailPage } from '../pages/UnitDetailPage'

export function AppRoutes() {
  return (
    <DemoProvider>
      <Routes>
        <Route path="/onboarding" element={<OnboardingPage />} />
        <Route element={<AppLayout />}>
          <Route path="/" element={<TodayPage />} />
          <Route path="/session/:unitId" element={<SessionPage />} />
          <Route path="/roadmap" element={<RoadmapPage />} />
          <Route path="/roadmap/units/:unitId" element={<UnitDetailPage />} />
          <Route path="/projects" element={<ProjectsPage />} />
          <Route path="/projects/:projectId" element={<ProjectDetailPage />} />
          <Route path="/settings" element={<SettingsPage />} />
          <Route path="*" element={<NotFoundPage />} />
        </Route>
      </Routes>
    </DemoProvider>
  )
}
