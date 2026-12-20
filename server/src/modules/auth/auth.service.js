import bcrypt from 'bcryptjs'
import { randomBytes } from 'node:crypto'
import jwt from 'jsonwebtoken'
import { HttpError, unauthorized } from '../../middleware/errors.js'
import { createAccount, credentialsFor, revokeSessions, sessionUser } from '../users/user.service.js'

const cost = 12
const dummyHash = bcrypt.hash(randomBytes(32).toString('hex'), cost)
const claims = { issuer: 'rehearsal-api', audience: 'rehearsal-web' }

export async function register({ fullName, email, password }) {
  return createAccount({ fullName, email, passwordHash: await bcrypt.hash(password, cost) })
}

export async function authenticate({ email, password }) {
  const account = await credentialsFor(email)
  const valid = await bcrypt.compare(password, account?.passwordHash ?? await dummyHash)
  if (!account || !valid) {
    throw new HttpError(401, 'INVALID_LOGIN', 'Incorrect email or password.')
  }
  return account
}

export function issueToken(account, config) {
  return jwt.sign({ version: account.sessionVersion }, config.secret, {
    ...claims, algorithm: 'HS256', subject: account.id, expiresIn: config.ttl,
  })
}

export function verifyToken(token, config) {
  let payload
  try {
    payload = jwt.verify(token, config.secret, { ...claims, algorithms: ['HS256'] })
  } catch {
    throw unauthorized()
  }
  if (!/^[a-f0-9]{24}$/.test(payload.sub) || !Number.isInteger(payload.version) ||
      !Number.isInteger(payload.exp)) throw unauthorized()
  return { _id: payload.sub, sessionVersion: payload.version }
}

export async function changePassword(identity, { currentPassword, newPassword }) {
  const account = await sessionUser(identity, true)
  if (!await bcrypt.compare(currentPassword, account.passwordHash)) {
    throw new HttpError(403, 'WRONG_PASSWORD', 'Current password is incorrect.')
  }
  await revokeSessions(identity, await bcrypt.hash(newPassword, cost))
}
