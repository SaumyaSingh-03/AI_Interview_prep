import { AudioLines, Monitor, Moon, Sun } from 'lucide-react'
import { useState, useSyncExternalStore } from 'react'
import { Link } from 'react-router'
import { avatarUrl } from './api.js'

export function Brand() {
  return <Link className="brand" to="/" aria-label="Rehearsal home"><AudioLines size={33} strokeWidth={2.6} /><span>Rehearsal</span></Link>
}

function subscribeTheme(notify) {
  window.addEventListener('rehearsal-theme', notify)
  return () => window.removeEventListener('rehearsal-theme', notify)
}

export function Theme() {
  const theme = useSyncExternalStore(subscribeTheme, () => document.documentElement.dataset.theme || 'system')
  function change(value) {
    document.documentElement.dataset.theme = value
    window.dispatchEvent(new Event('rehearsal-theme'))
    try { localStorage.setItem('rehearsal-theme', value) } catch { /* Session only */ }
  }
  return <div className="themes" role="group" aria-label="Appearance">
    {[[Sun, 'light'], [Moon, 'dark'], [Monitor, 'system']].map(([Icon, name]) =>
      <button key={name} aria-pressed={theme === name} aria-label={name + ' theme'} title={name + ' theme'}
        onClick={() => change(name)}><Icon size={17} /></button>)}
  </div>
}

export function Avatar({ user }) {
  const [failed, setFailed] = useState(null)
  const revision = user.avatarRevision
  return <span className="avatar" aria-hidden="true">
    {revision && revision !== failed ? <img src={avatarUrl(revision)} crossOrigin="use-credentials" alt=""
      onError={() => setFailed(revision)} /> : (user.fullName || 'Member').trim().split(/\s+/).slice(0, 2).map(n => n[0]).join('').toUpperCase()}
  </span>
}

export function Artwork({ variant = 'rise' }) {
  return <svg className="art" viewBox="0 0 320 210" fill="none" aria-hidden="true">
    <circle cx="174" cy="95" r="79" fill="#dfa071" opacity=".42" />
    <circle cx="171" cy="96" r="53" fill="#d46440" />
    <path fill="#799580" d="M12 193Q28 94 116 122T305 106V193Z" />
    <path fill="#345443" d="M49 193Q116 111 192 135T312 157V193Z" />
    {Array.from({ length: 11 }, (_, i) => <path key={i} stroke="#ffe3c7" opacity=".75"
      d={'M' + (78 + 9*i) + ' 193 Q173 ' + (119 + i*5) + ' 306 ' + (161 + i*3)} />)}
    <path d="M18 193H314M31 192V145Q31 65 99 65T167 145V192" stroke="currentColor" strokeWidth="1.6" />
    <path d="M53 193V144Q53 88 99 88T145 144V193" stroke="currentColor" strokeWidth="1.6" />
    {variant === 'voice' ? <g fill="var(--surface)">
      <path d="M187 53q0-26 26-26h54q25 0 25 26v19q0 24-25 24h-41l-25 17 4-18q-18-4-18-23Z" />
      {[9,21,34,17,39,27,10].map((h,i) => <rect key={i} fill="#a93d20" x={208+i*10} y={62-h/2} width="5" height={h} rx="2.5" />)}
    </g> : <path stroke="currentColor" strokeWidth="2" d="M215 42q12-3 18 7 3-12 14-15m-9 34q12-3 18 7 3-12 14-15M73 38h24M85 26v24"/>}
  </svg>
}
