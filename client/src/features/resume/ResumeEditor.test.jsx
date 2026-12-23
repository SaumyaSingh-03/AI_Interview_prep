import { test, expect, vi } from 'vitest'
import { render, screen, fireEvent, cleanup } from '@testing-library/react'
import { MemoryRouter } from 'react-router'
import { request } from '../../shared/api.js'
import Setup from '../interviews/Setup.jsx'

test('the API accepts saved and deleted resume envelopes separately from account responses', async () => {
  const resume = { projects: ['Example'], skills: [] }
  vi.stubGlobal('fetch', vi.fn().mockResolvedValueOnce(Response.json({ resume }))
    .mockResolvedValueOnce(Response.json({ resume: null })).mockResolvedValueOnce(Response.json({ user: {} })))
  try {
    expect(await request('/users/resume', { method: 'POST', body: resume })).toEqual({ resume })
    expect(await request('/users/resume', { method: 'DELETE', body: {} })).toEqual({ resume: null })
    await expect(request('/users/resume')).rejects.toThrow()
  } finally { vi.unstubAllGlobals() }
})

test('resume review limits the submitted plan to approved edits with separate save consent', async () => {
  const authenticatedRequest = vi.fn().mockResolvedValueOnce({ mode: 'mock' }).mockResolvedValue(null)
  const user = { targetRole: 'Developer', onboardingComplete: true, interviewType: 'technical', technicalSkills: ['SQL'] }
  render(<MemoryRouter><Setup session={{ user, authenticatedRequest }} /></MemoryRouter>)
  fireEvent.click(await screen.findByLabelText('My resume'))
  fireEvent.change(screen.getByLabelText('Or paste resume text'), { target: { value: 'Skills: HTML, SQL\nProjects: One - API\nTwo - Music' } })
  fireEvent.click(screen.getByText('Review pasted text'))
  fireEvent.click(screen.getByLabelText('Remove HTML'))
  fireEvent.change(screen.getByLabelText('Project 1'), { target: { value: 'One - REST API' } })
  fireEvent.click(screen.getByLabelText('Include project 2'))
  fireEvent.click(screen.getByLabelText('Adaptive follow-ups'))
  fireEvent.click(screen.getByText('Review setup'))
  const generate = screen.getByText('Generate questions')
  expect(generate.disabled).toBe(true)
  expect(authenticatedRequest).toHaveBeenCalledTimes(1)
  fireEvent.click(screen.getByLabelText(/Use these details/))
  fireEvent.click(generate)
  const [path, { body }] = authenticatedRequest.mock.calls[1]
  expect(path).toBe('/interviews')
  expect(body).toMatchObject({ adaptive: true, resume: { skills: ['SQL'], projects: ['One - REST API'] } })
  cleanup()
})
