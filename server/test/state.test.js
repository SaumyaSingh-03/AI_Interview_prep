import test from 'node:test'
import assert from 'node:assert/strict'
import { Session } from '../src/modules/interviews/session.model.js'
import { transition, recover, scoreSession } from '../src/modules/interviews/state.js'

test('deadline survives pause, hydration and resume, never submitting a draft', () => {
  const doc = new Session({ status: 'ready', count: 5, minutes: 10 })
  assert.throws(() => transition(doc, 'complete', new Date()))
  transition(doc, 'start', new Date(0))
  transition(doc, 'pause', new Date(100))
  const restored = Session.hydrate(doc.toObject())
  transition(restored, 'resume', new Date(200))
  assert.equal(+restored.deadline, 600000)
  assert.throws(() => transition(restored, 'start', new Date()))
  restored.draft = 'partial'
  recover(restored, new Date(700000))
  assert.equal(restored.status, 'completed')
  assert.equal(restored.answers.length, 0)
  assert.equal(restored.overall, null)
})

test('incomplete or failed results never score, missing and skipped positions get no credit', () => {
  const session = { status: 'active', count: 5, answers: [{ status: 'evaluated', feedback: { overall: 83 } }] }
  assert.equal(scoreSession(session), null)
  session.status = 'completed'
  session.answers.push({ status: 'failed' })
  assert.equal(scoreSession(session), null)
  session.answers[1].status = 'skipped'
  assert.equal(scoreSession(session), 17)
})

test('stale generation and evaluation leases become retryable', () => {
  const s = { status: 'generating', generationLease: new Date(0), answers: [{ status: 'processing', lease: new Date(0) }] }
  recover(s, new Date())
  assert.equal(s.status, 'failed')
  assert.equal(s.answers[0].status, 'failed')
})
