import { useCallback, useEffect, useRef, useState } from 'react'
import { useLocation } from 'react-router'
import { request } from '../../shared/api.js'

// Vite can return a plain 500 before Express has opened its listener.
const transient = new Set([0, 408, 500, 502, 503, 504])
const delays = [1000, 2000, 4000, 5000, 5000, 5000, 5000, 5000, 5000]

export function useSession() {
  const { pathname } = useLocation()
  const [initiallyProtected] = useState(() => !['/', '/login', '/register'].includes(pathname))
  const [user, setUser] = useState(null)
  const milestones = useRef(null)
  useEffect(() => { milestones.current = null }, [user?.id])
  const [notice, setNotice] = useState('')
  const [status, setStatus] = useState('checking')
  const [attempt, setAttempt] = useState(0)

  useEffect(() => {
    const controller = new AbortController()
    const { signal } = controller
    let timer
    let retries = 0
    const deadline = setTimeout(() => {
      clearTimeout(timer)
      controller.abort()
      setStatus('failed')
    }, 40000)

    async function restore() {
      if (signal.aborted) return
      try {
        const data = await request('/auth/me', { signal })
        if (signal.aborted) return
        setUser(data.user)
      } catch (error) {
        if (signal.aborted) return
        if (error.status === 401 || error.code === 'SESSION_INVALID') {
          if (initiallyProtected) setNotice('Please sign in to access your account.')
        } else if (transient.has(error.status) && retries < delays.length) {
          if (!retries) setStatus('waiting')
          timer = setTimeout(restore, delays[retries++])
          return
        } else {
          clearTimeout(deadline)
          setStatus('failed')
          return
        }
      }
      clearTimeout(deadline)
      setStatus('done')
    }

    // StrictMode cleans up its first mount before this microtask runs.
    Promise.resolve().then(restore)
    return () => {
      clearTimeout(timer)
      clearTimeout(deadline)
      controller.abort()
    }
  }, [attempt, initiallyProtected])

  function retry() {
    setStatus('checking')
    setAttempt(value => value + 1)
  }

  const authenticatedRequest = useCallback(async (path, options) => {
    try {
      return await request(path, options)
    } catch (error) {
      if (error.code === 'SESSION_INVALID') {
        setUser(null)
        setNotice(error.message)
        return null
      }
      throw error
    }
  }, [])

  async function submit(path, body, method = 'POST') {
    const result = await authenticatedRequest(path, { body, method })
    if (result === null) return
    setUser(result?.user ?? null)
    setNotice(path === '/auth/password' ? 'Password changed. Sign in with your new password.' : '')
  }

  return { user, milestones, loading: status === 'checking' || status === 'waiting',
    waiting: status === 'waiting', failed: status === 'failed', retry, submit, notice, authenticatedRequest }
}
