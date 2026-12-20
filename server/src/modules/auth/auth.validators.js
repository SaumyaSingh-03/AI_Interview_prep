import { z } from 'zod'
import { email, fullName } from '../users/user.validators.js'

const password = z.string().min(1).max(72)
  .refine(value => Buffer.byteLength(value) <= 72, 'Password exceeds 72 UTF-8 bytes.')
const newPassword = password.refine(value => value.trim().length >= 12,
  'Use at least 12 characters excluding outer spaces.')

export const registration = z.strictObject({ fullName, email, password: newPassword })
export const login = z.strictObject({ email, password })
export const change = z.strictObject({ currentPassword: password, newPassword })
  .refine(data => data.newPassword !== data.currentPassword, 'Choose a different password.')
export const empty = z.strictObject({})
