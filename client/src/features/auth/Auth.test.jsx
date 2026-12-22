import { afterEach, expect, test, vi } from 'vitest'
import { cleanup, fireEvent, render, screen } from '@testing-library/react'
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
  render(<MemoryRouter initialEntries={[path]}><Shell /></MemoryRouter>)
  return fetch
}

afterEach(() => {
  cleanup()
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
  let fail = true
  setup('/profile', () => fail ? Response.json({}, { status: 503 }) : Response.json({ user }))
  await screen.findByText('Retry')
  fail = false
  fireEvent.click(screen.getByText('Retry'))
  await screen.findByText('Your profile')
})
