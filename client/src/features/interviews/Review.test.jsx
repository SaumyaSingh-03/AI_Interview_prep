import { afterEach, expect, test, vi } from 'vitest'
import { cleanup, fireEvent, render, screen } from '@testing-library/react'
import { MemoryRouter } from 'react-router'
import Report from './Report.jsx'
import { Goal } from './Achievements.jsx'
import { Activity, Trend } from './Progress.jsx'
import History from './History.jsx'
import Setup from './Setup.jsx'

afterEach(cleanup)
const item = { id: '1', title: 'SQL practice', kind: 'practice', status: 'completed', minutes: 0,
  startedAt: new Date().toISOString(), completedAt: new Date().toISOString(), topics: ['SQL'],
  mode: 'guided', provider: 'mock', overall: null, count: 1, unresolved: 1, breakdown: [],
  review: [{ question: { id: 'q1', text: 'Explain SQL' }, status: 'failed', text: 'My answer' }] }

test('weekly goal keeps the true count and caps only the visual progress', () => {
  const { rerender } = render(<Goal rewards={{ weekly: 1, goal: 3 }} />)
  const bar = screen.getByLabelText('Weekly answer goal')
  expect(bar.value).toBe(1)
  screen.getByText('1 answer completed.')
  expect(screen.queryByText('Weekly goal achieved')).toBeNull()
  rerender(<Goal rewards={{ weekly: 3, goal: 3 }} />)
  screen.getByText('Weekly goal achieved')
  screen.getByText('3 answers completed.')
  rerender(<Goal rewards={{ weekly: 11, goal: 3 }} />)
  screen.getByText('11 answers completed, 8 beyond your goal.')
  expect(bar.value).toBe(3)
  expect(bar.max).toBe(3)
  expect(bar.getAttribute('aria-valuetext')).toContain('11 answers completed, goal 3')
})

test('trend points distinguish same-day attempts with UTC time, order and unmodified scores', () => {
  const entries = [
    { date: '2026-12-21T23:30:00Z', score: 0 },
    { date: '2026-12-21T23:45:00Z', score: 100 },
  ]
  const { rerender } = render(<Trend entries={entries.slice(0, 1)} />)
  expect(screen.queryByRole('button')).toBeNull()
  rerender(<Trend entries={entries} />)
  const first = screen.getByRole('button', { name: /Interview 1 .*Dec 21, 2026.*11:30:00.*UTC .* 0\/100/ })
  const last = screen.getByRole('button', { name: /Interview 2 .*11:45:00.*100\/100/ })
  expect(first.style.top).toBe('100%')
  expect(last.style.top).toBe('0%')
  expect(last.getAttribute('aria-pressed')).toBe('true')
  fireEvent.focus(first)
  expect(first.getAttribute('aria-pressed')).toBe('true')
  fireEvent.click(last)
  expect(last.getAttribute('aria-pressed')).toBe('true')
})

test('weekly dates reflect the supplied UTC days across month boundaries', () => {
  const week = Array.from({ length: 7 }, (_, i) => ({
    day: new Date(Date.UTC(2026, 0, 29 + i)).toISOString().slice(0, 10), count: i,
  }))
  render(<Activity data={{ week, weeklyDays: 6 }} />)
  screen.getByText(/Jan 29 – Feb 4 · 6 active days · UTC/)
  screen.getByLabelText('2026-02-04')
})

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
