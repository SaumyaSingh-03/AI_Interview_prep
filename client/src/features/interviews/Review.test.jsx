import { afterEach, expect, test, vi } from 'vitest'
import { cleanup, fireEvent, render, screen } from '@testing-library/react'
import { MemoryRouter } from 'react-router'
import Report from './Report.jsx'
import History from './History.jsx'
import Setup from './Setup.jsx'

afterEach(cleanup)
const item = { id: '1', title: 'SQL practice', kind: 'practice', status: 'completed', minutes: 0,
  startedAt: new Date().toISOString(), completedAt: new Date().toISOString(), topics: ['SQL'],
  mode: 'guided', provider: 'mock', overall: null, count: 1, unresolved: 1, breakdown: [],
  review: [{ question: { id: 'q1', text: 'Explain SQL' }, status: 'failed', text: 'My answer' }] }

test('incomplete practice report preserves the original answer and requests a targeted retry', () => {
  const run = vi.fn()
  render(<MemoryRouter><Report item={item} run={run} /></MemoryRouter>)
  screen.getByText('My answer')
  fireEvent.click(screen.getByText('Retry evaluation'))
  expect(run).toHaveBeenCalledWith('retry', { questionId: 'q1' })
})

test('history links to stored results and requires confirmation to delete', async () => {
  const authenticatedRequest = vi.fn().mockResolvedValue({ items: [item] })
  const confirm = vi.spyOn(window, 'confirm').mockReturnValue(false)
  render(<MemoryRouter><History session={{ authenticatedRequest }} /></MemoryRouter>)
  expect((await screen.findByText('View report')).getAttribute('href')).toBe('/interviews/1')
  fireEvent.click(screen.getByText('Delete'))
  expect(authenticatedRequest).toHaveBeenCalledTimes(1)
  confirm.mockRestore()
})

test('practice setup submits one topic without duplicating interview options', async () => {
  const authenticatedRequest = vi.fn().mockResolvedValueOnce({ mode: 'mock' }).mockResolvedValue(null)
  const user = { onboardingComplete: true, technicalSkills: ['SQL'] }
  render(<MemoryRouter><Setup practice session={{ user, authenticatedRequest }} /></MemoryRouter>)
  fireEvent.click(await screen.findByText('Review setup'))
  fireEvent.click(screen.getByText('Generate questions'))
  expect(authenticatedRequest.mock.calls[1][0]).toBe('/interviews/practice')
  expect(authenticatedRequest.mock.calls[1][1].body.topic).toBe('SQL')
})
