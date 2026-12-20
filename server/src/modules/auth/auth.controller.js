import * as schema from './auth.validators.js'
import { authenticate, changePassword, issueToken, register } from './auth.service.js'
import { publicUser, revokeSessions } from '../users/user.service.js'

function beginSession(res, account, status) {
  const config = res.app.locals.config
  res.cookie(config.cookieName, issueToken(account, config),
    { ...config.cookie, maxAge: config.ttl * 1000 })
  res.status(status).json({ user: publicUser(account) })
}

function endSession(res) {
  const config = res.app.locals.config
  res.clearCookie(config.cookieName, config.cookie).status(204).end()
}

export async function signup(req, res) {
  beginSession(res, await register(schema.registration.parse(req.body)), 201)
}

export async function signin(req, res) {
  beginSession(res, await authenticate(schema.login.parse(req.body)), 200)
}

export async function logout(req, res) {
  schema.empty.parse(req.body ?? {})
  await revokeSessions(req.identity)
  endSession(res)
}

export async function password(req, res) {
  await changePassword(req.identity, schema.change.parse(req.body))
  endSession(res)
}

export function me(req, res) {
  res.json({ user: req.user })
}
