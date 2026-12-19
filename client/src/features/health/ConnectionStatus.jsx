import { useEffect, useState } from 'react'
import { RefreshCw } from 'lucide-react'
import { getJson } from '../../shared/api.js'

const labels = {
  checking: 'Checking connection…',
  online: 'API connected',
  offline: 'API unavailable',
}

export default function ConnectionStatus() {
  const [attempt, setAttempt] = useState(0)
  const [state, setState] = useState('checking')

  useEffect(() => {
    const controller = new AbortController()
    const { signal } = controller
    getJson('/health', signal).then((data) => {
      if (!signal.aborted) {
        setState(data?.status === 'ok' && data.service === 'rehearsal-api' ? 'online' : 'offline')
      }
    }).catch(() => {
      if (!signal.aborted) setState('offline')
    })
    return () => controller.abort()
  }, [attempt])

  return (
    <div className="flex items-center gap-3 text-sm font-medium">
      <span className={`size-2.5 rounded-full ${state === 'online' ? 'bg-sage' : state === 'offline' ? 'bg-rust' : 'bg-stone-400'}`} />
      <span role="status">{labels[state]}</span>
      <button
        className="cursor-pointer rounded-full p-3 hover:bg-black/5 focus-visible:outline-rust disabled:cursor-wait"
        aria-label="Check API connection again"
        disabled={state === 'checking'}
        onClick={() => { setState('checking'); setAttempt(n => n + 1) }}
      >
        <RefreshCw size={16} className={state === 'checking' ? 'motion-safe:animate-spin' : ''} />
      </button>
    </div>
  )
}
