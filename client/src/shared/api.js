const origin = (import.meta.env.VITE_API_ORIGIN || '').replace(/\/$/, '')

const messages = {
  INVALID_LOGIN: 'Incorrect email or password.',
  SESSION_INVALID: 'Your session ended. Please sign in again.',
  EMAIL_TAKEN: 'This email is already registered. Try signing in.',
  WRONG_PASSWORD: 'Current password is incorrect.',
  INVALID_INPUT: 'Check your entries and try again.',
  RATE_LIMIT: 'Too many attempts. Please try again in 15 minutes.',
  CSRF: 'Request blocked. Check the site address and refresh the page.',
  UNAVAILABLE: 'The database is unavailable. Please try again shortly.',
}

export async function request(path, { method = 'GET', body, signal } = {}) {
  const timeout = AbortSignal.timeout(path === '/health' ? 8000 : 15000)
  let response
  try {
    response = await fetch(origin + '/api/v1' + path, {
      method, credentials: 'include',
      signal: signal ? AbortSignal.any([signal, timeout]) : timeout,
      headers: body ? { 'Content-Type': 'application/json', 'X-Rehearsal': '1' } : {},
      body: JSON.stringify(body),
    })
  } catch {
    throw Error('Could not reach Rehearsal. Check your connection and try again.')
  }
  if (response.status === 204 && ['/auth/logout', '/auth/password'].includes(path)) return
  const data = await response.json().catch(() => null)
  if (!response.ok || !data || (path !== '/health' && !data.user)) {
    const code = data?.error?.code
    const error = Error(Object.hasOwn(messages, code) ? messages[code] : 'Request failed. Please try again.')
    error.code = code
    throw error
  }
  return data
}

export const getJson = (path, signal) => request(path, { signal })
