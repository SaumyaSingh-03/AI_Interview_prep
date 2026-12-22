import { useCallback, useEffect, useRef, useState } from 'react'
import { useLocation } from 'react-router'
import { request } from '../../shared/api.js'

export function useSession() {
  const { pathname } = useLocation()
  const [initiallyProtected] = useState(() => !['/', '/login', '/register'].includes(pathname))
  const [user, setUser] = useState(null)
  const milestones = useRef(null)
  useEffect(() => { milestones.current = null }, [user?.id])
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

  return { user, milestones, loading, failed, retry, submit, notice, authenticatedRequest }
}
