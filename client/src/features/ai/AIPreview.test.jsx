import { afterEach, expect, test, vi } from 'vitest'
import { cleanup, fireEvent, render, screen } from '@testing-library/react'
import { MemoryRouter } from 'react-router'
import { Shell } from '../../App.jsx'

afterEach(() => {
  cleanup()
  vi.unstubAllGlobals()
})

function mount(handler) {
  vi.stubGlobal('fetch', async (url, options) => {
    if (url.endsWith('/health')) return Response.json({ service: 'rehearsal-api', status: 'ok' })
    if (url.endsWith('/auth/me')) return Response.json({ user: { onboardingComplete: true } })
    if (url.endsWith('/ai/mode')) return Response.json({ mode: 'mock' })
    return handler(url, options)
  })
  render(<MemoryRouter initialEntries={['/ai']}><Shell /></MemoryRouter>)
}

test('mock preview renders plain text and submits only a question ID and answer', async () => {
  const answer = 'A short example'
  let sent
  mount((url, options) => {
    if (url.endsWith('/questions')) return Response.json({
      mode: 'mock', questions: [{ id: 'q', text: '<b>Question</b>', topic: 'Java', difficulty: 'beginner' }],
    })
    sent = JSON.parse(options.body)
    return Response.json({ mode: 'mock', feedback: {
      overall: 20, clarity: 30, completeness: 15, relevance: 20, technicalAccuracy: 15,
      strengths: [], improvements: ['Try an example'], suggestedStructure: ['Context'], improvedAnswer: 'Sample',
    } })
  })
  await screen.findByText('Mock mode')
  fireEvent.click(screen.getByText('Generate question'))
  await screen.findByText('<b>Question</b>')
  fireEvent.change(screen.getByLabelText('Your answer'), { target: { value: answer } })
  fireEvent.click(screen.getByText('Evaluate answer'))
  await screen.findByText(/Mock feedback/)
  expect(sent).toEqual({ questionId: 'q', answer })
})

test('provider errors show safe copy and do not manufacture a question', async () => {
  mount(() => Response.json({ error: { code: 'AI_TIMEOUT', message: 'private details' } }, { status: 504 }))
  fireEvent.click(await screen.findByText('Generate question'))
  await screen.findByText(/model took too long/)
  expect(screen.queryByText('private details')).toBeNull()
  expect(screen.queryByLabelText('Your answer')).toBeNull()
})

test('expired AI access clears the authenticated shell', async () => {
  mount(() => Response.json({ error: { code: 'SESSION_INVALID' } }, { status: 401 }))
  fireEvent.click(await screen.findByText('Generate question'))
  await screen.findByText('Welcome back')
  expect(screen.queryByText('Mock mode')).toBeNull()
})
