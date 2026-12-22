import { Route, Routes, Navigate, useLocation } from 'react-router'
import Onboarding from './Onboarding.jsx'
import Setup from './Setup.jsx'
import History from './History.jsx'
import Workspace from './Workspace.jsx'
import Dashboard from './Dashboard.jsx'

export default function PracticeApp({ session }) {
  const seen = session.milestones
  const location = useLocation()
  return <main className="workspace">
    <Routes>
      <Route path="/onboarding" element={<Onboarding session={session} />} />
      <Route path="/new" element={<Setup key={location.key} session={session} />} />
      <Route path="/practice" element={<Setup key={location.key} session={session} practice />} />
      <Route path="/interviews/:id" element={<Workspace key={location.pathname} session={session} />} />
      <Route path="/history" element={<History session={session} />} />
      <Route path="/analytics" element={<Dashboard session={session} seen={seen} full />} />
      <Route path="/dashboard" element={<Dashboard session={session} seen={seen} />} />
      <Route path="/achievements" element={<Dashboard session={session} seen={seen} badges />} />
      <Route path="*" element={<Navigate to="/dashboard" replace />} />
    </Routes>
  </main>
}
