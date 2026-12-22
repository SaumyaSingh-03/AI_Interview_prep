import { lazy, Suspense, useEffect, useRef } from 'react'
import { BrowserRouter, Link, Navigate, Route, Routes, useLocation } from 'react-router'
import AIPreview from './features/ai/AIPreview.jsx'
import AuthPage from './features/auth/AuthPage.jsx'
import { useSession } from './features/auth/useSession.js'
import Profile from './features/profile/Profile.jsx'
import { Brand, Theme } from './shared/Brand.jsx'
import { Sidebar } from './shared/Navigation.jsx'
import Landing from './Landing.jsx'

const PracticeApp = lazy(() => import('./features/interviews/PracticeApp.jsx'))

export function Shell() {
  const session = useSession()
  const { user, loading, failed } = session
  const { pathname, hash } = useLocation()
  const home = pathname === '/'
  const guest = ['/login', '/register'].includes(pathname)
  const previousPath = useRef(pathname)
  useEffect(() => {
    const navigated = pathname !== previousPath.current
    previousPath.current = pathname
    if (navigated && !hash) {
      document.getElementById('page')?.focus({ preventScroll: true })
      document.documentElement.scrollTop = 0
    }
  }, [pathname, hash])
  const routes = <Suspense fallback={<p className="workspace" role="status">Loading your workspace…</p>}>
    <Routes>
      <Route path="/" element={<Landing user={user} />} />
      {(loading || failed) ? <Route path="*" element={null} /> : <>
        {['/login', '/register'].map(path => <Route key={path} path={path} element={user
          ? <Navigate replace to={user.onboardingComplete ? '/dashboard' : path === '/register' ? '/onboarding' : '/profile'} />
          : <AuthPage key={path} register={path === '/register'} session={session} />} />)}
        {user && <>
          <Route path="/profile" element={<Profile key={user.id} session={session} />} />
          <Route path="/password" element={<Profile key="security" session={session} security />} />
          {import.meta.env.DEV && <Route path="/ai" element={<AIPreview session={session} />} />}
        </>}
        <Route path="*" element={user ? <PracticeApp key={user.id} session={session} /> : <Navigate replace to="/login" />} />
      </>}
    </Routes>
  </Suspense>
  const page = <div id="page" tabIndex={-1}>{routes}</div>
  return <>
    <a className="skip" href="#page">Skip to content</a>
    {user && !home && !guest
      ? <Sidebar key={user.id} session={session} focused={pathname.startsWith('/interviews/')}>{page}</Sidebar>
      : <div className="public">
        <header className="top"><Brand /><Theme />
          {loading ? <span role="status">Checking session…</span> : failed ?
            <p role="alert">Connection failed. <button className="action" onClick={session.retry}>Retry</button></p> :
            user ? <Link className="primary" to="/dashboard">Dashboard</Link> :
              <Link className="secondary" to={pathname === '/login' ? '/register' : '/login'}>{pathname === '/login' ? 'Register' : 'Sign in'}</Link>}
        </header>
        {page}
        <footer className="top"><Brand /><p className="muted">Interview preparation · Your private practice space</p></footer>
      </div>}
  </>
}

export default function App() {
  return <BrowserRouter><Shell /></BrowserRouter>
}
