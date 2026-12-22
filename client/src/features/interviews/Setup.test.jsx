import { fireEvent, render, screen, cleanup } from '@testing-library/react'
import { MemoryRouter } from 'react-router'
import { afterEach, test, vi, expect } from 'vitest'
import Onboarding from './Onboarding.jsx'
import Setup from './Setup.jsx'
import Dashboard from './Dashboard.jsx'

afterEach(cleanup)
const user = { fullName: 'Robin Green', targetRole: 'Developer', experienceLevel: 'student',
  preferredTopics: ['Java'], technicalSkills: ['React'], interviewType: 'both',
  preparationGoals: 'Learn', onboardingComplete: true }

test('onboarding preserves saved preferences through review and completion', async () => {
  const submit = vi.fn()
  render(<MemoryRouter><Onboarding session={{ user, submit }} /></MemoryRouter>)
  for (let n = 0; n < 3; n++) fireEvent.click(screen.getByText('Next step'))
  fireEvent.click(screen.getByText('Complete setup'))
  expect(submit).toHaveBeenCalledWith('/users/onboarding', expect.objectContaining({
    preferredTopics: ['Java'], technicalSkills: ['React'],
  }))
})

test('review uses profile topics and requests exactly the chosen count', async () => {
  const authenticatedRequest = vi.fn().mockResolvedValueOnce({ mode: 'mock' }).mockResolvedValue(null)
  render(<MemoryRouter><Setup session={{ user, authenticatedRequest }} /></MemoryRouter>)
  const count = await screen.findByLabelText('15')
  fireEvent.click(count)
  expect(count.checked).toBe(true)
  fireEvent.click(screen.getByText('Review setup'))
  fireEvent.click(screen.getByText('Generate questions'))
  expect(authenticatedRequest.mock.calls[1][1].body).toMatchObject({ count: 15, topics: ['Java'], category: 'mixed' })
})

test('dashboard offers recovery for a failed request', async () => {
  const authenticatedRequest = vi.fn().mockRejectedValueOnce(Error('Network issue'))
    .mockResolvedValue({ items: [], recommendations: [], groups: [], week: [], current: 1, weeklyDays: 1 })
  render(<MemoryRouter><Dashboard session={{ user, authenticatedRequest }} /></MemoryRouter>)
  fireEvent.click(await screen.findByText('Retry'))
  await screen.findByText(/Start your first interview/)
  screen.getByText('1 day')
  screen.getByText(/1 active day · UTC/)
})
