import { lazy, Suspense, useState } from 'react'
import { BrowserRouter, Link, Navigate, Route, Routes } from 'react-router'
import { AudioLines } from 'lucide-react'
import AIPreview from './features/ai/AIPreview.jsx'
import AuthPage from './features/auth/AuthPage.jsx'
import { useSession } from './features/auth/useSession.js'
import Profile from './features/profile/Profile.jsx'
import ConnectionStatus from './features/health/ConnectionStatus.jsx'

const PracticeApp = lazy(() => import('./features/interviews/PracticeApp.jsx'))

function Preview() {
  return (
    <main className="grid flex-1 items-center gap-8 py-12 md:grid-cols-[1.2fr_1fr] md:py-20">
      <section>
        <p className="mb-7 flex items-center gap-3 text-xs font-bold tracking-[0.18em] text-rust uppercase">
          <span className="h-px w-9 bg-current" /> Interview preparation
        </p>
        <h1 className="font-serif text-[clamp(3.25rem,7.6vw,7.75rem)] leading-[0.98] tracking-[-0.05em]">
          Find your<br /><em className="text-rust">interview voice.</em>
        </h1>
        <p className="mt-6 max-w-md text-lg leading-relaxed text-ink/80">
          A space to practice technical and HR interviews, get feedback, and see how your answers improve.
        </p>
      </section>
      <img src="/conversation.svg" width="500" height="450" alt=""
        className="mx-auto w-4/5 max-w-lg md:w-full" />
    </main>
  )
}

function Navigation({ session }) {
  const [pending, setPending] = useState(false)
  const [error, setError] = useState('')
  async function logout() {
    setPending(true)
    setError('')
    try {
      await session.submit('/auth/logout', {})
    } catch (err) {
      setError(err.message)
    } finally {
      setPending(false)
    }
  }
  if (session.loading) return <p role="status">Checking session…</p>
  if (session.failed) return (
    <p role="alert">Session check failed. <button className="underline" onClick={session.retry}>Retry</button></p>
  )
  return (
    <nav aria-label="Account" className="app-nav">
      {session.user ? (
        <>
          <Link to="/dashboard">Dashboard</Link>
          <Link to="/new">New interview</Link>
          <Link to="/practice">Practice</Link>
          <Link to="/history">History</Link>
          <Link to="/analytics">Analytics</Link>
          <Link to="/profile">Profile</Link>
          <Link to="/ai">AI preview</Link>
          <button disabled={pending} onClick={logout} className="underline underline-offset-4">
            {pending ? 'Signing out…' : 'Sign out everywhere'}
          </button>
          {error && <span role="alert">{error}</span>}
        </>
      ) : (
        <>
          <Link to="/login">Sign in</Link>
          <Link to="/register" className="primary">Create account</Link>
        </>
      )}
    </nav>
  )
}

export function Shell() {
  const session = useSession()
  const waiting = session.loading || session.failed
  const account = security => session.user
    ? <Profile session={session} security={security} />
    : <Navigate replace to="/login" />
  const auth = register => session.user
    ? <Navigate replace to={session.user.onboardingComplete ? '/dashboard' : register ? '/onboarding' : '/profile'} />
    : <AuthPage key={String(register)} register={register} session={session} />

  return (
    <div className="mx-auto flex min-h-svh max-w-[1480px] flex-col px-[6vw]">
      <header className="flex flex-wrap items-center justify-between gap-4 border-b border-ink/25 py-6 md:py-8">
        <Link to="/" className="flex items-center gap-2 font-serif text-3xl font-semibold tracking-tight sm:text-4xl">
          <AudioLines className="mb-1 text-rust" size={32} strokeWidth={2.5} />
          Rehearsal
        </Link>
        <Navigation session={session} />
      </header>
      <Routes>
        <Route path="/" element={<Preview />} />
        {waiting ? <Route path="*" element={<main className="flex-1" />} /> : (
          <>
            <Route path="/login" element={auth(false)} />
            <Route path="/register" element={auth(true)} />
            <Route path="/profile" element={account(false)} />
            <Route path="/ai" element={session.user
              ? <AIPreview session={session} />
              : <Navigate replace to="/login" />} />
            <Route path="/password" element={account(true)} />
            <Route path="*" element={session.user
              ? <Suspense fallback={<main role="status" className="py-16">Loading your workspace…</main>}>
                  <PracticeApp key={session.user.id} session={session} />
                </Suspense>
              : <Navigate replace to="/login" />} />
          </>
        )}
      </Routes>
      <footer className="flex flex-wrap items-center justify-between gap-2 border-t border-ink/25 py-5">
        <p className="text-sm text-ink/75">Rehearsal &nbsp; / &nbsp; Interview preparation</p>
        <ConnectionStatus />
      </footer>
    </div>
  )
}

export default function App() {
  return <BrowserRouter><Shell /></BrowserRouter>
}
