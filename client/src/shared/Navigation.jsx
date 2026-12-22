import { useRef, useState } from 'react'
import { NavLink, Link } from 'react-router'
import { House, Plus, BookOpen, History, ChartNoAxesCombined, Award, LogOut, PanelLeft, Menu, X } from 'lucide-react'
import { Avatar, Brand, Theme } from './Brand.jsx'

function AccountLinks({ session, close }) {
  const [pending, setPending] = useState(false)
  const [error, setError] = useState('')
  async function logout() {
    setPending(true)
    try { await session.submit('/auth/logout', {}) } catch (err) { setError(err.message) }
    finally { setPending(false) }
  }
  return <>
    <NavLink to="/new" className="primary" title="New interview" aria-label="New interview" onClick={close}><Plus /><span>New interview</span></NavLink>
    <nav aria-label="Workspace">
      {[[House, 'Dashboard'], [BookOpen, 'Practice'], [History, 'History'], [ChartNoAxesCombined, 'Analytics'], [Award, 'Achievements']].map(([Icon, text]) =>
        <NavLink key={text} aria-label={text} title={text} to={'/' + text.toLowerCase()} onClick={close}>
          <Icon size={20} /><span>{text}</span>
        </NavLink>)}
    </nav>
    <div className="account-links">
      <Theme />
      <NavLink to="/profile" onClick={close} aria-label="Profile" title="Profile">
        <Avatar user={session.user} /><span><b>{session.user.fullName || 'Member'}</b><small>Profile</small></span>
      </NavLink>
      <button onClick={logout} disabled={pending} aria-label="Sign out everywhere" title="Sign out everywhere">
        <LogOut size={18} /><span>{pending ? 'Signing out…' : 'Sign out everywhere'}</span>
      </button>
      {error && <p role="alert">{error}</p>}
    </div>
  </>
}

export function Sidebar({ session, focused, children }) {
  const [small, setSmall] = useState(false)
  const [opened, setOpened] = useState(false)
  const dialog = useRef(null)
  const close = () => dialog.current?.close()
  if (focused) return <div className="focus-room">
    <header className="top"><Brand /><Theme /><Link to="/history" className="action">Exit to history</Link></header>
    {children}
  </div>
  return <div className={'shell' + (small ? ' compact' : '')}>
    <aside className="rail">
      <Brand />
      <button className="fold" aria-label="Toggle sidebar" aria-expanded={!small} onClick={() => setSmall(!small)}><PanelLeft size={17} /></button>
      <AccountLinks session={session} />
    </aside>
    <header className="mobile top">
      <Brand /><button className="icon" aria-label="Open navigation" aria-haspopup="dialog" onClick={() => { setOpened(true); dialog.current.showModal() }}><Menu /></button>
    </header>
    <dialog onClose={() => setOpened(false)} ref={dialog} aria-label="Navigation" onClick={e => { if (e.target === dialog.current) close() }}>
      <div className="drawer rail">
        <div className="top"><span onClick={close}><Brand /></span><button className="icon" aria-label="Close navigation" onClick={close}><X /></button></div>
        {opened && <AccountLinks session={session} close={close} />}
      </div>
    </dialog>
    <div className="content">{children}</div>
  </div>
}
