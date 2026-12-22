import { afterEach, test, expect, vi } from 'vitest'
import { render, fireEvent, cleanup, screen } from '@testing-library/react'
import { useState } from 'react'
import { Theme } from './Brand.jsx'
import { Chips } from './Choices.jsx'
import { Field } from './Form.jsx'
import { decodePhoto } from '../features/profile/Photo.jsx'

afterEach(() => {
  cleanup()
  delete document.documentElement.dataset.theme
  localStorage.removeItem('rehearsal-theme')
})

test('appearance persists only the explicit choice and can return to system', () => {
  render(<Theme />)
  for (const mode of ['dark', 'light', 'system']) {
    fireEvent.click(screen.getByLabelText(mode + ' theme'))
    expect(document.documentElement.dataset.theme).toBe(mode)
    expect(localStorage.getItem('rehearsal-theme')).toBe(mode)
    expect(screen.getByLabelText(mode + ' theme').getAttribute('aria-pressed')).toBe('true')
  }
})

test('password visibility preserves the value and accessible name', () => {
  render(<Field name="password" label="Password" type="password" />)
  const input = screen.getByLabelText('Password')
  fireEvent.change(input, { target: { value: 'example' } })
  fireEvent.click(screen.getByLabelText('Show password'))
  expect(input.type).toBe('text')
  fireEvent.click(screen.getByLabelText('Hide password'))
  expect(input.type).toBe('password')
  expect(input.value).toBe('example')
})

test('topic chips support keyboard entry, duplicate rejection and removal', () => {
  function Example() {
    const [value, set] = useState([])
    return <Chips label="Topics" name="topics" options={['Java']} value={value} onChange={set} />
  }
  render(<Example />)
  const input = screen.getByPlaceholderText(/Search or add/)
  for (const value of ['SQL', 'sql']) {
    fireEvent.change(input, { target: { value } })
    fireEvent.keyDown(input, { key: 'Enter' })
  }
  screen.getByText(/distinct entries/)
  fireEvent.click(screen.getByLabelText('Remove SQL'))
  expect(screen.queryByLabelText('Remove SQL')).toBeNull()
})

test('file size, type and header are checked before image decoding', async () => {
  const slice = vi.fn(() => ({ arrayBuffer: async () => new Uint8Array([1, 2]).buffer }))
  const file = { type: 'image/png', size: 6 * 1024 * 1024, slice }
  await expect(decodePhoto(file)).rejects.toThrow(/JPEG/)
  expect(slice).not.toHaveBeenCalled()
  await expect(decodePhoto({ ...file, size: 2 })).rejects.toThrow(/JPEG/)
  await expect(decodePhoto({ ...file, size: 2, type: 'image/svg+xml' })).rejects.toThrow(/JPEG/)
})
