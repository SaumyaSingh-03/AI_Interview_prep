const origin = (import.meta.env.VITE_API_ORIGIN || '').replace(/\/$/, '')

export const avatarUrl = revision => origin + '/api/v1/users/avatar/' + encodeURIComponent(revision)

const messages = {
  SESSION_CONFLICT: 'Your session changed. Reload to see the latest progress.',
  PROVIDER_CHANGED: 'Restore the original provider settings to continue this session.',
  BUSY: 'Please wait a minute before trying again.',
  NOT_FOUND: 'This record is unavailable.',
  TOO_LARGE: 'Shorten your answer and try again.',
  AI_BUSY: 'The preview is busy. Wait a minute before trying again.',
  AI_DAILY_LIMIT: 'Daily preview limit reached. Try again tomorrow.',
  AI_TIMEOUT: 'The model took too long. Try again.',
  AI_INVALID_OUTPUT: 'The response failed validation. Please try again.',
  AI_BLOCKED: 'This response was withheld. Try a different question.',
  AI_UNAVAILABLE: 'The model is unavailable. Check the local model service.',
  AI_CONFIG: 'The model needs configuration on the server.',
  AI_EXPIRED: 'That question has expired. Generate a new question.',
  PROFILE_REQUIRED: 'Save your interview preferences first.',
  INVALID_LOGIN: 'Incorrect email or password.',
  SESSION_INVALID: 'Your session ended. Please sign in again.',
  EMAIL_TAKEN: 'This email is already registered. Try signing in.',
  WRONG_PASSWORD: 'Current password is incorrect.',
  INVALID_INPUT: 'Check your entries and try again.',
  RATE_LIMIT: 'Too many attempts. Please try again in 15 minutes.',
  CSRF: 'Request blocked. Check the site address and refresh the page.',
  UNAVAILABLE: 'The database is unavailable. Please try again shortly.',
}

export async function request(path, { method = 'GET', body, signal, keepalive = false } = {}) {
  const preview = path.startsWith('/ai/')
  const engine = path.startsWith('/interviews') || path.startsWith('/analytics')
  const generating = method === 'POST' && (['/interviews', '/interviews/practice'].includes(path) ||
    path.endsWith('/regenerate'))
  const evaluating = preview || (engine && /\/(submit|retry)$/.test(path))
  const timeout = AbortSignal.timeout(generating ? 780000 : path.endsWith('/submit') ? 390000 : evaluating ? 190000 : path === '/health' ? 8000 : 15000)
  let response
  try {
    response = await fetch(origin + '/api/v1' + path, {
      method, keepalive, credentials: 'include',
      signal: signal ? AbortSignal.any([signal, timeout]) : timeout,
      headers: body ? { 'Content-Type': 'application/json', 'X-Rehearsal': '1' } : {},
      body: JSON.stringify(body),
    })
  } catch {
    const error = Error('Could not reach Rehearsal. Check your connection and try again.')
    error.status = 0
    throw error
  }
  if (response.status === 204 && ['/auth/logout', '/auth/password'].includes(path)) return
  const data = await response.json().catch(() => null)
  const valid = path === '/users/resume'
    ? data?.resume === null || (Array.isArray(data?.resume?.projects) && Array.isArray(data?.resume?.skills))
    : engine || (preview ? data?.mode : path === '/health' || data?.user)
  if (!response.ok || !data || !valid) {
    const code = data?.error?.code
    const error = Error(Object.hasOwn(messages, code) ? messages[code] : 'Request failed. Please try again.')
    error.code = code
    error.status = response.status
    throw error
  }
  return data
}

export const getJson = (path, signal) => request(path, { signal })
