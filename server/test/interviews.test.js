import test, { before, after } from 'node:test'
import assert from 'node:assert/strict'
import { randomBytes, randomUUID } from 'node:crypto'
import { once } from 'node:events'
import { isolatedMongo } from '../testing/isolated.js'
import { connectDatabase, disconnectDatabase } from '../src/config/database.js'
import { readConfig } from '../src/config/env.js'
import { createApp } from '../src/app.js'
import { createAI } from '../src/modules/ai/service.js'
import { mockProvider } from '../src/modules/ai/providers/mock.js'
import { Session } from '../src/modules/interviews/session.model.js'

let db, server, config, user, stranger, failure, calls = 0
async function boot() {
  await connectDatabase(config.uri)
  const provider = { complete(prompt, options) {
    calls++
    const scenario = failure === prompt.kind ? 'failure' : 'success'
    return mockProvider(scenario).complete(prompt, options)
  } }
  server = createApp(config, createAI(config.ai, { provider, track: () => {} })).listen(0, config.host)
  await once(server, 'listening')
}
async function close() {
  server?.close()
  await disconnectDatabase()
}
const input = overrides => ({
  requestId: randomUUID(), category: 'technical', count: 5, targetRole: 'Developer',
  topics: ['React'], difficulty: 'beginner', mode: 'guided', minutes: 0, ...overrides,
})
async function call(path, body, status = 200, cookie = user, method = body ? 'POST' : 'GET', headers = {}) {
  const result = await fetch('http://127.0.0.1:' + server.address().port + '/api/v1/' + path, {
    method, headers: { Origin: config.origin, 'Content-Type': 'application/json',
      'X-Rehearsal': '1', cookie: cookie ?? '', ...headers }, body: JSON.stringify(body),
  })
  if (status) assert.equal(result.status, status, path + ' returned ' + result.status)
  const data = await result.json()
  assert.doesNotMatch(JSON.stringify(data), /expectedPoints|evaluationCriteria|passwordHash|sessionVersion/)
  return { ...data, http: result.status, cookie: result.headers.get('set-cookie')?.split(';')[0] }
}
async function account(name) {
  const { cookie } = await call('auth/register', {
    fullName: 'Robin Green', email: name + '@example.org', password: randomBytes(16).toString('hex'),
  }, 201)
  await call('users/onboarding', { targetRole: 'Developer', experienceLevel: 'student',
    technicalSkills: ['React'], preparationGoals: 'Practice', interviewType: 'both' }, 200, cookie)
  return cookie
}
before(async () => {
  db = await isolatedMongo()
  config = readConfig({ NODE_ENV: 'test', JWT_SECRET: randomBytes(32).toString('hex'),
    MONGODB_URI: db.getUri('engine'), AI_MAX_RETRIES: 0, AI_DAILY_REQUEST_LIMIT: 200 })
  await boot()
  user = await account('owner')
  stranger = await account('other')
})
after(async () => {
  try { await close() } finally { await db?.stop() }
})
const path = id => 'interviews/' + id

test('strict configuration, CSRF and ownership checks cover read, write and deletion', async () => {
  await call('interviews', undefined, 401, '')
  await call('interviews', input(), 403, user, 'POST', { Origin: 'https://example.org' })
  for (const bad of [{ count: 4 }, { difficulty: 'expert' }, { overall: 100 }, { topics: [] }]) {
    await call('interviews', input(bad), 400)
  }
  const { session } = await call('interviews', input())
  const url = path(session.id)
  await call(url, undefined, 404, stranger)
  await call(url, {}, 404, stranger, 'DELETE')
  await call(url + '/complete', {}, 409)
  await call(url + '/results', undefined, 409)
  const questionId = (await call(url + '/start', {})).session.current.id
  await call(url + '/submit', { questionId, answer: 'text' }, 404, stranger)
  const other = (await call('interviews', input())).session
  await call(path(other.id) + '/start', {})
  await call(path(other.id) + '/submit', { questionId, answer: 'wrong session' }, 409)
  await call(url + '/submit', { questionId, answer: ' ' }, 400)
  await call(url + '/submit', { questionId, answer: 'text', overall: 90 }, 400)
  await call(url + '/skip', { questionId: randomUUID() }, 409)
})

test('idempotent creation, generation retry and mixed batches produce 15 unique questions', async () => {
  const body = input({ count: 15, category: 'mixed' })
  failure = 'questions'
  const { session } = await call('interviews', body)
  assert.equal(session.status, 'failed')
  failure = null
  const url = path(session.id)
  assert.equal((await call(url + '/regenerate', {})).session.status, 'ready')
  const before = calls
  assert.equal((await call('interviews', body)).session.id, session.id)
  assert.equal(calls, before)
  const doc = await Session.findById(session.id)
  assert.equal(new Set(doc.questions.map(q => q.text)).size, 15)
  assert.equal(doc.questions.filter(q => q.category === 'technical').length, 8)
  await call(url + '/regenerate', {}, 409)
})

test('draft and timer survive app restart, mock scores stay concealed, completion is idempotent', async () => {
  const { session } = await call('interviews', input({ mode: 'mock', minutes: 10 }))
  const url = path(session.id)
  let live = (await call(url + '/start', {})).session
  const deadline = live.deadline
  const questionId = live.current.id
  await call(url + '/draft', { questionId, answer: 'draft' }, 200, user, 'PATCH')
  await call(url + '/pause', {})
  await call(url + '/skip', { questionId }, 409)
  await close()
  await boot()
  live = (await call(url + '/resume', {})).session
  assert.equal(live.draft, 'draft')
  assert.equal(live.deadline, deadline)
  const before = calls
  const request = () => call(url + '/submit', { questionId, answer: 'unsure' }, null)
  const results = await Promise.all([request(), request()])
  assert.deepEqual(results.map(r => r.http).sort(), [200, 409])
  assert.equal(calls, before + 1)
  live = (await call(url)).session
  assert.equal(live.position, 1)
  assert.equal(live.review, undefined)
  assert.equal(live.overall, null)
  for (let n = 1; n < 5; n++) live = (await call(url + '/skip', { questionId: live.current.id })).session
  const report = (await call(url + '/complete', {})).session
  assert.equal(report.overall, 4)
  assert.equal(report.review[0].feedback.overall, 20)
  assert.equal(report.skipped, 4)
  assert.equal((await call(url + '/complete', {})).session.completedAt, report.completedAt)
  await call(url + '/submit', { questionId, answer: 'again' }, 409)
})

test('practice keeps submitted text after evaluation failure and retries once', async () => {
  const { session } = await call('interviews/practice', { requestId: randomUUID(), topic: 'SQL', difficulty: 'advanced' })
  const url = path(session.id)
  const questionId = (await call(url + '/start', {})).session.current.id
  failure = 'evaluation'
  const result = (await call(url + '/submit', { questionId, answer: 'my answer' })).session
  failure = null
  assert.equal(result.review[0].text, 'my answer')
  assert.equal(result.overall, null)
  assert.equal(result.review[0].status, 'failed')
  assert.equal(result.review[0].failure, 'AI_UNAVAILABLE')
  const retried = (await call(url + '/retry', { questionId })).session
  assert.equal(retried.overall, 20)
  assert.equal(retried.review[0].failure, undefined)
  await call(url + '/retry', { questionId }, 409)
  const list = await call('interviews?kind=practice&search=SQL')
  assert.equal(list.total, 1)
  assert.ok(!JSON.stringify(list).includes('my answer'))
})

test('analytics enforces owner boundaries, excludes failed scores and reflects deletion', async () => {
  await call('analytics', undefined, 401, '')
  const other = await call('analytics', undefined, 200, stranger)
  assert.equal(other.attempted, 0)
  const { session } = await call('interviews/practice', { requestId: randomUUID(), topic: 'Python', difficulty: 'advanced' })
  const url = path(session.id)
  const questionId = (await call(url + '/start', {})).session.current.id
  const initial = await call('analytics')
  failure = 'evaluation'
  await call(url + '/submit', { questionId, answer: 'My private example' })
  failure = null
  const pending = await call('analytics')
  assert.equal(pending.attempted, initial.attempted + 1)
  assert.ok(!JSON.stringify(pending).includes('My private example'))
  assert.equal(pending.groups[0].practiceCount, initial.groups[0].practiceCount)
  await call(url + '/retry', { questionId })
  const scored = await call('analytics')
  assert.equal(scored.groups[0].practiceCount, initial.groups[0].practiceCount + 1)
  assert.equal(scored.attempted, pending.attempted)
  assert.equal(scored.rewards.xp, initial.rewards.xp + 5)
  assert.equal(pending.rewards.xp, scored.rewards.xp)
  await call(url + '/complete', {})
  assert.equal((await call('analytics')).rewards.xp, scored.rewards.xp)
  await call(url, {}, 200, user, 'DELETE')
  assert.equal((await call('analytics')).attempted, initial.attempted)
  assert.equal((await call('analytics')).rewards.xp, initial.rewards.xp)
  await call(url, undefined, 404)
})

test('history recovers an interrupted evaluation and only one concurrent retry claims it', async () => {
  const { session } = await call('interviews/practice', { requestId: randomUUID(), topic: 'Java', difficulty: 'beginner' })
  const url = path(session.id)
  const questionId = (await call(url + '/start', {})).session.current.id
  // Reproduce a crash after the durable answer write and before the provider result.
  await Session.updateOne({ _id: session.id }, {
    status: 'completed', completedAt: new Date(),
    answers: [{ questionId, text: 'Stored answer', submittedAt: new Date(),
      status: 'processing', job: randomUUID(), lease: new Date(1) }],
  })
  const before = calls
  await call('interviews?kind=practice')
  assert.equal((await Session.findById(session.id)).answers[0].status, 'failed')
  const report = (await call(url + '/results')).session
  assert.equal(report.overall, null)
  assert.equal(report.review[0].text, 'Stored answer')
  assert.equal(calls, before)
  const retry = () => call(url + '/retry', { questionId }, null)
  const results = await Promise.all([retry(), retry()])
  assert.deepEqual(results.map(r => r.http).sort(), [200, 409])
  assert.equal(calls, before + 1)
  const recovered = (await call(url + '/results')).session
  assert.equal(recovered.review.length, 1)
  assert.equal(recovered.review[0].status, 'evaluated')
  assert.equal(recovered.overall, 20)
})

test('avatars are private and replaceable, goal changes cannot set XP', async () => {
  const path = 'users/avatar'
  const first = { rgb: Buffer.alloc(76800, 230).toString('base64') }
  await call(path, first, 401, '')
  await call(path, first, 403, user, 'POST', { 'X-Rehearsal': '' })
  for (const invalid of [{ rgb: '<svg/>' }, { rgb: '!'.repeat(first.rgb.length) }, { ...first, owner: 'other' }]) {
    await call(path, invalid, 400)
  }
  await call(path, { rgb: 'A'.repeat(110000) }, 413)
  const saved = (await call(path, first)).user
  const url = path + '/' + saved.avatarRevision
  assert.ok(saved.avatarRevision)
  assert.equal(saved.avatar, undefined)
  assert.equal((await call('auth/me')).user.avatarRevision, saved.avatarRevision)
  await call(url, undefined, 404, stranger)
  const response = await fetch('http://127.0.0.1:' + server.address().port + '/api/v1/' + url, { headers: { cookie: user } })
  assert.equal(response.headers.get('content-type'), 'image/png')
  const png = Buffer.from(await response.arrayBuffer())
  assert.equal(png.readUInt32BE(16), 160)
  assert.equal(png.readUInt32BE(20), 160)
  const next = (await call(path, { rgb: 'A'.repeat(first.rgb.length) })).user
  assert.notEqual(next.avatarRevision, saved.avatarRevision)
  await call(url, undefined, 404)
  assert.equal((await call(path, {}, 200, user, 'DELETE')).user.avatarRevision, null)
  await call(path + '/' + next.avatarRevision, undefined, 404)
  for (const change of [{ xp: 999 }, { weeklyGoal: 0 }, { weeklyGoal: 1.5 }, { avatar: 'fake' }]) {
    await call('users/profile', change, 400, user, 'PATCH')
  }
  await call('users/profile', { weeklyGoal: 12 }, 200, user, 'PATCH')
  assert.equal((await call('analytics')).rewards.goal, 12)
  assert.equal((await call('analytics', undefined, 200, stranger)).rewards.goal, 10)
})

test('expired deadline closes a paused session without submitting remaining questions', async () => {
  const { session } = await call('interviews', input({ minutes: 10, count: 10, category: 'hr' }))
  const url = path(session.id)
  await call(url + '/start', {})
  await call(url + '/pause', {})
  await Session.updateOne({ _id: session.id }, { deadline: new Date(1) })
  const report = (await call(url)).session
  assert.equal(report.expired, true)
  assert.equal(report.answered, 0)
  assert.equal(report.review.length, 10)
  await call(url + '/resume', {}, 409)
})
