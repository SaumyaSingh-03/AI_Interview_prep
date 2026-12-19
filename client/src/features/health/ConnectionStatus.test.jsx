import { afterEach, expect, test, vi } from 'vitest'
import { cleanup, fireEvent, render, screen } from '@testing-library/react'
import ConnectionStatus from './ConnectionStatus.jsx'

afterEach(() => {
  cleanup()
  vi.unstubAllGlobals()
})

test('shows an outage and lets the user check again', async () => {
  const request = vi.fn()
    .mockRejectedValueOnce(new Error('offline'))
    .mockResolvedValueOnce(Response.json({ status: 'ok', service: 'rehearsal-api' }))
  vi.stubGlobal('fetch', request)
  render(<ConnectionStatus />)
  await screen.findByText('API unavailable')
  fireEvent.click(screen.getByRole('button', { name: 'Check API connection again' }))
  await screen.findByText('API connected')
  expect(request.mock.calls[1][0]).toMatch(/\/api\/v1\/health$/)
})

test('rejects a successful response from the wrong service', async () => {
  vi.stubGlobal('fetch', async () => Response.json({ status: 'ok' }))
  render(<ConnectionStatus />)
  await screen.findByText('API unavailable')
})
