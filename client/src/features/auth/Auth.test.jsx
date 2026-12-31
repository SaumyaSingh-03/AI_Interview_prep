import { afterEach, expect, test, vi } from 'vitest'
import { StrictMode } from 'react'
import { act, cleanup, fireEvent, render, screen } from '@testing-library/react'
import { MemoryRouter } from 'react-router'
import { Shell } from '../../App.jsx'

const user = {
  fullName: 'Robin Green', email: 'robin@example.org', technicalSkills: [],
  targetRole: '', preparationGoals: '', experienceLevel: '', interviewType: '',
}
const expired = () => Response.json({ error: { code: 'SESSION_INVALID' } }, { status: 401 })
function setup(path, respond) {
  const fetch = vi.fn(async (url, options) => url.endsWith('/health')
    ? Response.json({ status: 'ok', service: 'rehearsal-api' }) : respond(url, options))
  vi.stubGlobal('fetch', fetch)
  render(<StrictMode><MemoryRouter initialEntries={[path]}><Shell /></MemoryRouter></StrictMode>)
  return fetch
}

afterEach(() => {
  cleanup()
  vi.useRealTimers()
  vi.unstubAllGlobals()
})

test('protected URL waits for restoration and shows the saved profile', async () => {
  setup('/profile', () => Response.json({ user }))
  expect(document.activeElement).toBe(document.body)
  expect(screen.queryByText('Your profile')).toBeNull()
  await screen.findByDisplayValue(user.fullName)
})

test('guests are redirected, login sends credentials and CSRF header, logout protects profile', async () => {
  const fetch = setup('/profile', url => {
    if (url.endsWith('/auth/me')) return expired()
    if (url.endsWith('/auth/logout')) return new Response(null, { status: 204 })
    return Response.json({ user })
  })
  await screen.findByText('Welcome back')
  fireEvent.change(screen.getByLabelText('Email address'), { target: { value: user.email } })
  fireEvent.change(screen.getByLabelText('Password'), { target: { value: 'demo password' } })
  fireEvent.click(screen.getByRole('button', { name: 'Sign in' }))
  await screen.findByText('Your profile')
  expect(fetch).toHaveBeenCalledWith(expect.stringMatching(/auth\/login$/), expect.objectContaining({
    credentials: 'include', headers: expect.objectContaining({ 'X-Rehearsal': '1' }),
  }))
  fireEvent.click(screen.getByText('Sign out everywhere'))
  await screen.findByText('Welcome back')
  expect(screen.queryByText(user.email)).toBeNull()
})

test('expired profile save returns to login with a safe explanation', async () => {
  setup('/profile', url => url.endsWith('/auth/me') ? Response.json({ user }) : expired())
  fireEvent.click(await screen.findByText('Save name'))
  await screen.findByText(/Your session ended/)
  expect(screen.queryByText('Your profile')).toBeNull()
})

test('a failed session check can be retried without assuming logout', async () => {
  vi.useFakeTimers()
  let fail = true
  const fetch = setup('/profile', () => fail ? Response.json({}, { status: 503 }) : Response.json({ user }))
  await advance(40000)
  expect(fetch).toHaveBeenCalledTimes(10)
  screen.getByText('Retry')
  fail = false
  fireEvent.click(screen.getByText('Retry'))
  await advance(1)
  screen.getByText('Your profile')
  expect(fetch).toHaveBeenCalledTimes(11)
})

const advance = ms => act(async () => { await vi.advanceTimersByTimeAsync(ms) })

test('one initial check backs off through Vite and network failures and restores the profile', async () => {
  vi.useFakeTimers()
  let count = 0
  const fetch = setup('/profile', () => {
    count++
    if (count === 1) return new Response('', { status: 500 })
    if (count === 2) throw new TypeError('offline')
    return Response.json({ user })
  })
  await advance(999)
  expect(fetch).toHaveBeenCalledTimes(1)
  screen.getByText('Connecting to Rehearsal…')
  expect(screen.queryByText('Retry')).toBeNull()
  await advance(2000)
  expect(fetch).toHaveBeenCalledTimes(2)
  await advance(1)
  screen.getByDisplayValue(user.fullName)
  await advance(45000)
  expect(fetch).toHaveBeenCalledTimes(3)
})

test('a plain 401 ends restoration and a failed login is never replayed', async () => {
  vi.useFakeTimers()
  const fetch = setup('/profile', url => new Response(null, { status: url.endsWith('/me') ? 401 : 503 }))
  await advance(10)
  screen.getByText('Welcome back')
  fireEvent.change(screen.getByLabelText('Email address'), { target: { value: user.email } })
  fireEvent.change(screen.getByLabelText('Password'), { target: { value: 'demo password' } })
  fireEvent.click(screen.getByRole('button', { name: 'Sign in' }))
  await advance(45000)
  expect(fetch.mock.calls.map(([, options]) => options.method)).toEqual(['GET', 'POST'])
})

test('the overall deadline aborts an in-flight check and ignores a late success', async () => {
  vi.useFakeTimers()
  const pending = Promise.withResolvers()
  const fetch = setup('/profile', () => pending.promise)
  await advance(40000)
  expect(fetch.mock.calls[0][1].signal.aborted).toBe(true)
  await act(async () => { pending.resolve(Response.json({ user })) })
  screen.getByText('Retry')
  expect(screen.queryByText('Your profile')).toBeNull()
})

test('unmount cancels pending backoff', async () => {
  vi.useFakeTimers()
  const fetch = setup('/profile', () => new Response(null, { status: 502 }))
  await advance(100)
  cleanup()
  await advance(45000)
  expect(fetch).toHaveBeenCalledTimes(1)
})
