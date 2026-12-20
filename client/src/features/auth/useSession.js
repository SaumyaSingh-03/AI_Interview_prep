import { useEffect, useState } from 'react'
import { useLocation } from 'react-router'
import { request } from '../../shared/api.js'

export function useSession() {
  const { pathname } = useLocation()
  const [initiallyProtected] = useState(() => ['/profile', '/password'].includes(pathname))
  const [user, setUser] = useState(null)
  const [notice, setNotice] = useState('')
  const [loading, setLoading] = useState(true)
  const [failed, setFailed] = useState(false)
  const [attempt, setAttempt] = useState(0)

  useEffect(() => {
    const controller = new AbortController()
    const { signal } = controller
    request('/auth/me', { signal }).then(data => {
      if (!signal.aborted) setUser(data.user)
    }).catch(error => {
      if (signal.aborted) return
      if (error.code !== 'SESSION_INVALID') setFailed(true)
      else if (initiallyProtected) setNotice('Please sign in to access your account.')
    }).finally(() => {
      if (!signal.aborted) setLoading(false)
    })
    return () => controller.abort()
  }, [attempt, initiallyProtected])

  function retry() {
    setFailed(false)
    setLoading(true)
    setAttempt(value => value + 1)
  }

  async function submit(path, body, method = 'POST') {
    try {
      const result = await request(path, { body, method })
      setUser(result?.user ?? null)
      setNotice(path === '/auth/password' ? 'Password changed. Sign in with your new password.' : '')
    } catch (error) {
      if (error.code === 'SESSION_INVALID') {
        setUser(null)
        setNotice(error.message)
        return
      }
      throw error
    }
  }

  return { user, loading, failed, retry, submit, notice }
}
