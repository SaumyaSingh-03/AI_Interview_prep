import assert from 'node:assert/strict'
import { randomBytes } from 'node:crypto'
import { once } from 'node:events'
import { after, before, test } from 'node:test'
import { createApp } from '../src/app.js'
import { readConfig } from '../src/config/env.js'
import { connectDatabase, disconnectDatabase } from '../src/config/database.js'
import { User } from '../src/modules/users/user.model.js'
import { issueToken } from '../src/modules/auth/auth.service.js'
import { isolatedMongo } from '../testing/isolated.js'

let mongo, config, server
const password = randomBytes(18).toString('hex')
const account = name => ({ fullName: 'Casey Morgan', email: name + '@example.com', password })
const settings = {
  targetRole: 'Frontend developer', experienceLevel: 'student',
  technicalSkills: ['React', 'JS'], interviewType: 'both', preparationGoals: 'Explain tradeoffs',
}

before(async () => {
  mongo = await isolatedMongo()
  config = readConfig({
    NODE_ENV: 'test', MONGODB_URI: mongo.getUri('isolated'), JWT_SECRET: randomBytes(32).toString('hex'),
  })
  await connectDatabase(config.uri)
  server = createApp(config).listen(0, '127.0.0.1')
  await once(server, 'listening')
})

after(async () => {
  server?.close()
  try { await disconnectDatabase() } finally { await mongo?.stop() }
})

async function request(path, status, body, cookie = '', headers = {}, listener = server) {
  const response = await fetch('http://127.0.0.1:' + listener.address().port + '/api/v1/' + path, {
    method: body === undefined ? 'GET' : ['users/profile', 'auth/password'].includes(path) ? 'PATCH' : 'POST',
    headers: { Origin: config.origin, 'X-Rehearsal': '1', 'Content-Type': 'application/json', cookie, ...headers },
    body: JSON.stringify(body),
  })
  assert.equal(response.status, status, path + ' returned ' + response.status)
  const raw = await response.text()
  assert.doesNotMatch(raw, /passwordHash|sessionVersion|stack|JWT_SECRET|\$2[aby]\$/)
  assert.ok(!raw.includes(password))
  const data = raw && JSON.parse(raw)
  if (status >= 400) assert.equal(typeof data.error.code, 'string')
  const setCookie = response.headers.get('set-cookie')
  return { ...data, setCookie, cookie: setCookie?.split(';')[0], headers: response.headers }
}

test('registration normalizes email, creates a bcrypt hash and enforces uniqueness', async () => {
  const fields = account('One')
  const { user, setCookie, cookie } = await request('auth/register', 201, fields)
  assert.equal(user.email, 'one@example.com')
  assert.equal(user.onboardingComplete, false)
  assert.match(setCookie, /HttpOnly/)
  assert.match(setCookie, /SameSite=Lax/)
  assert.match(setCookie, /Max-Age=7200/)
  const stored = await User.findById(user.id)
  assert.equal(stored.passwordHash, undefined)
  const secret = await User.findById(user.id).select('+passwordHash')
  assert.ok(/^\$2[aby]\$12\$/.test(secret.passwordHash))
  assert.equal((await request('auth/me', 200, undefined, cookie)).user.id, user.id)
  await request('auth/register', 409, account('one'))
})

test('registration rejects unsafe, extra and invalid input', async () => {
  for (const invalid of [{ fullName: ' ' }, { email: 'bad' }, { password: 'short' },
    { password: '界'.repeat(25) }, { email: { $ne: null } }, { admin: true }]) {
    await request('auth/register', 400, { ...account('bad'), ...invalid })
  }
  await request('auth/register', 413, { text: 'x'.repeat(17000) })
})

test('protected endpoints reject missing, invalid and expired credentials', async () => {
  const { user } = await request('auth/register', 201, account('expiry'))
  const token = issueToken({ id: user.id, sessionVersion: 0 }, { ...config, ttl: -1 })
  for (const cookie of ['', 'rehearsal=invalid', 'rehearsal=' + token]) {
    await request('auth/me', 401, undefined, cookie)
    await request('users/profile', 401, {}, cookie)
    await request('users/onboarding', 401, settings, cookie)
  }
})

test('profile changes and onboarding are isolated and persist after login', async () => {
  const first = await request('auth/register', 201, account('first'))
  const second = await request('auth/register', 201, account('second'))
  for (const field of [{ _id: second.user.id }, { onboardingComplete: true }, { passwordHash: 'bad' },
    { technicalSkills: [3] }, { $set: {} }, {}, { email: second.user.email }]) {
    await request('users/profile', 400, field, first.cookie)
  }
  await request('users/profile', 200, { fullName: 'Robin Green' }, first.cookie)
  await request('users/onboarding', 400, { ...settings, experienceLevel: 'bad' }, first.cookie)
  await request('users/onboarding', 200, settings, first.cookie)
  const login = await request('auth/login', 200, { email: first.user.email, password })
  const { user } = await request('users/profile', 200, undefined, login.cookie)
  assert.equal(user.fullName, 'Robin Green')
  assert.equal(user.onboardingComplete, true)
  for (const key of Object.keys(settings)) assert.deepEqual(user[key], settings[key])
  assert.deepEqual((await request('users/profile', 200, undefined, second.cookie)).user, second.user)
})

test('credential errors match, password change revokes all sessions and logout rejects replay', async () => {
  const api = createApp(config).listen(0, '127.0.0.1')
  await once(api, 'listening')
  const call = (path, status, body, cookie) => request('auth/' + path, status, body, cookie, {}, api)
  try {
    const { email } = account('password')
    const original = await call('register', 201, account('password'))
    const wrong = await call('login', 401, { email, password: 'wrong' })
    const unknown = await call('login', 401, { email: 'unknown@example.com', password })
    assert.deepEqual(wrong.error, unknown.error)
    const other = await call('login', 200, { email, password })
    const newPassword = randomBytes(16).toString('hex')
    await call('password', 403, { currentPassword: 'wrong', newPassword }, original.cookie)
    const change = await call('password', 204, { currentPassword: password, newPassword }, original.cookie)
    assert.match(change.setCookie, /1970/)
    await call('me', 401, undefined, original.cookie)
    await call('me', 401, undefined, other.cookie)
    await call('login', 401, { email, password })
    const fresh = await call('login', 200, { email, password: newPassword })
    const logout = await call('logout', 204, {}, fresh.cookie)
    assert.match(logout.setCookie, /1970/)
    await call('me', 401, undefined, fresh.cookie)
  } finally { api.close() }
})

test('rejects off-origin and missing CSRF headers and sets security headers', async () => {
  const blocked = await request('auth/login', 403, {}, '', { Origin: 'https://example.org' })
  assert.notEqual(blocked.headers.get('access-control-allow-origin'), 'https://example.org')
  assert.equal(blocked.headers.get('x-content-type-options'), 'nosniff')
  await request('auth/logout', 403, {}, '', { 'X-Rehearsal': '' })
  await request('auth/login', 415, {}, '', { 'Content-Type': 'text/plain' })
})

test('auth rate limit returns 429 and leaves health available', async t => {
  const api = createApp(config).listen(0, '127.0.0.1')
  t.after(() => api.close())
  await once(api, 'listening')
  for (let i = 0; i < 15; i++) await request('auth/login', 400, {}, '', {}, api)
  await request('auth/login', 429, {}, '', {}, api)
  await request('health', 200, undefined, '', {}, api)
})

test('only production selects a public listener', () => {
  const env = { MONGODB_URI: config.uri, JWT_SECRET: config.secret, CLIENT_URL: 'https://example.org' }
  assert.equal(readConfig(env).host, '127.0.0.1')
  assert.equal(readConfig({ ...env, NODE_ENV: 'development' }).host, '127.0.0.1')
  assert.equal(readConfig({ ...env, NODE_ENV: 'test' }).host, '127.0.0.1')
  assert.equal(readConfig({ ...env, NODE_ENV: 'production' }).host, '0.0.0.0')
})

test('production requires secure configuration', () => {
  const env = { NODE_ENV: 'production', CLIENT_URL: 'https://example.org',
    JWT_SECRET: config.secret, MONGODB_URI: config.uri }
  assert.equal(readConfig(env).cookie.secure, true)
  assert.throws(() => readConfig({ ...env, COOKIE_SECURE: 'false' }))
  assert.throws(() => readConfig({ ...env, JWT_SECRET: '' }))
  assert.throws(() => readConfig({ ...env, MONGODB_URI: '' }))
})

test('AI preview requires authentication, CSRF, saved preferences and question ownership', async t => {
  const api = createApp(config).listen(0, '127.0.0.1')
  t.after(() => api.close())
  await once(api, 'listening')
  const call = (path, status, body, cookie, headers) => request(path, status, body, cookie, headers, api)
  const input = { category: 'technical', difficulty: 'advanced' }
  await call('ai/mode', 401)
  await call('ai/questions', 401, input)
  await call('ai/evaluate', 401, {})
  const first = await call('auth/register', 201, account('preview'))
  const second = await call('auth/register', 201, account('stranger'))
  assert.equal((await call('ai/mode', 200, undefined, first.cookie)).mode, 'mock')
  await call('ai/questions', 403, input, first.cookie, { 'X-Rehearsal': '' })
  await call('ai/questions', 422, input, first.cookie)
  await call('users/onboarding', 200, settings, first.cookie)
  await call('ai/questions', 400, { ...input, count: 99 }, first.cookie)
  await call('ai/questions', 400, { ...input, userId: second.user.id }, first.cookie)
  const { mode, questions } = await call('ai/questions', 200, input, first.cookie)
  assert.equal(mode, 'mock')
  assert.deepEqual(Object.keys(questions[0]).sort(), ['category', 'difficulty', 'id', 'text', 'topic'])
  assert.ok(!JSON.stringify(questions).includes(first.user.email))
  const submission = { questionId: questions[0].id, answer: 'I am not sure.' }
  await call('ai/evaluate', 404, submission, second.cookie)
  await call('ai/evaluate', 400, { ...submission, answer: ' ' }, first.cookie)
  await call('ai/evaluate', 400, { ...submission, expectedPoints: [] }, first.cookie)
  const result = await call('ai/evaluate', 200, submission, first.cookie)
  assert.equal(result.mode, 'mock')
  assert.equal(result.feedback.overall, 20)
  assert.ok(!JSON.stringify(result.feedback).includes('evaluationCriteria'))
  await call('auth/logout', 204, {}, first.cookie)
  await call('ai/questions', 401, input, first.cookie)
})

test('readiness tracks database state and failures leave liveness intact', async () => {
  await request('ready', 200)
  await disconnectDatabase()
  try {
    await request('ready', 503)
    await request('users/profile', 503)
    await request('health', 200)
  } finally { await connectDatabase(config.uri) }
})
