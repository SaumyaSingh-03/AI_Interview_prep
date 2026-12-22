import { cleanup, render, fireEvent, screen } from '@testing-library/react'
import { afterEach, expect, test, vi } from 'vitest'
import { MemoryRouter, Route, Routes } from 'react-router'
import Workspace from './Workspace.jsx'

afterEach(cleanup)
export const item = { id: 'one', title: 'Developer', status: 'active', mode: 'mock', count: 5,
  position: 0, draft: 'recovered', current: { id: 'q1', text: 'Explain React' } }

function mount(first, next) {
  const authenticatedRequest = vi.fn().mockResolvedValueOnce({ session: first }).mockResolvedValue({ session: next })
  render(<MemoryRouter initialEntries={['/one']}><Routes>
    <Route path="/:id" element={<Workspace session={{ authenticatedRequest }} />} />
  </Routes></MemoryRouter>)
  return authenticatedRequest
}

test('loading a saved question leaves initial keyboard focus alone', async () => {
  mount(item, item)
  await screen.findByDisplayValue('recovered')
  expect(document.activeElement).toBe(document.body)
})

test('resume restores a draft and submission advances to the next question', async () => {
  const request = mount({ ...item, status: 'paused' }, item)
  fireEvent.click(await screen.findByText('Resume interview'))
  const editor = await screen.findByDisplayValue('recovered')
  request.mockResolvedValue({ session: { ...item, position: 1, current: { id: 'q2', text: 'What is state?' } } })
  fireEvent.change(editor, { target: { value: 'My answer' } })
  fireEvent.click(screen.getByText('Submit answer'))
  await screen.findByText('What is state?')
  cleanup()
  await new Promise(resolve => setTimeout(resolve, 0))
  expect(request).toHaveBeenCalledTimes(3)
  expect(request.mock.calls[2][1].body).toEqual({ questionId: 'q1', answer: 'My answer' })
})
