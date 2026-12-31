import { lazy, Suspense, useEffect, useRef } from 'react'
import { LoaderCircle } from 'lucide-react'
import { BrowserRouter, Link, Navigate, Route, Routes, useLocation } from 'react-router'
import AIPreview from './features/ai/AIPreview.jsx'
import AuthPage from './features/auth/AuthPage.jsx'
import { useSession } from './features/auth/useSession.js'
import Profile from './features/profile/Profile.jsx'
import { Brand, Theme } from './shared/Brand.jsx'
import { Sidebar } from './shared/Navigation.jsx'
import Landing from './Landing.jsx'

const PracticeApp = lazy(() => import('./features/interviews/PracticeApp.jsx'))

function SessionStatus({ session, compact }) {
  const { failed, waiting, retry } = session
  const title = failed ? 'Couldn’t connect to Rehearsal' : waiting ? 'Connecting to Rehearsal…' : 'Checking your session…'
  return <div role={failed ? 'alert' : 'status'} aria-atomic="true"
    className={compact ? 'actions muted' : 'grid justify-items-center gap-4 text-center'}>
    {!failed && <LoaderCircle aria-hidden="true" size={compact ? 18 : 30} className="text-rust motion-safe:animate-spin" />}
    <p className={compact ? undefined : 'display'}>{title}</p>
    {!compact && (failed || waiting) && <p className="muted">{failed
      ? 'Check your connection and try again.' : 'We’ll keep trying automatically for up to 40 seconds.'}</p>}
    {failed && <button className={compact ? 'action' : 'primary'} onClick={retry}>Retry</button>}
  </div>
}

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
      {(loading || failed) ? <Route path="*" element={<main className="grid min-h-[50svh] place-items-center py-8">
        <SessionStatus session={session} />
      </main>} /> : <>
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
          {loading || failed ? home && <SessionStatus session={session} compact /> :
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
