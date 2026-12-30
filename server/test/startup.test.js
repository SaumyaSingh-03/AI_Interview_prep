import test from 'node:test'
import assert from 'node:assert/strict'
import { startupDiagnostic } from '../src/config/startup.js'
import { openConnection } from '../src/config/database.js'

test('temporary SRV resolver failure can recover without changing the target', async () => {
  const uri = 'mongodb+srv://example.invalid/test'
  const attempts = []
  await openConnection(uri, {
    async connect(target) {
      attempts.push(target)
      if (attempts.length === 1) throw Object.assign(Error(), { code: 'ESERVFAIL' })
    },
    async disconnect() {},
  })
  assert.deepEqual(attempts, [uri, uri])
})

test('SRV waits for selection and retries one network reset, never authentication or local errors', async () => {
  const events = []
  let failure = { reason: { servers: new Map([[1, { error: { cause: { code: 'ECONNRESET' } } }]]) } }
  const driver = {
    async connect(_, options) {
      events.push([options.serverSelectionTimeoutMS, options.connectTimeoutMS])
      throw failure
    },
    async disconnect() { events.push('disconnect') },
  }
  const srv = 'mongodb+srv://example.invalid/test'
  await assert.rejects(openConnection(srv, driver), e => e === failure)
  assert.deepEqual(events, [[20000, 12000], 'disconnect', [20000, 12000]])
  await assert.rejects(openConnection('mongodb://example.invalid/test', driver), e => e === failure)
  failure = { code: 18 }
  await assert.rejects(openConnection(srv, driver), e => e === failure)
  assert.deepEqual(events.slice(3), [[5000, 5000], [20000, 12000]])
})

test('startup diagnostics recognize nested network failures without exposing driver data', () => {
  const error = { name: 'MongooseServerSelectionError', message: 'private',
    reason: { servers: new Map([['private', { error: { name: 'private',
      cause: { code: 'ENOTFOUND', syscall: 'querySrv', hostname: 'private' } } }]]) } }
  assert.equal(startupDiagnostic('Connection', error),
    'Connection failed (MongooseServerSelectionError, ENOTFOUND, querySrv)')
  assert.equal(startupDiagnostic('Indexes', { code: 13, errmsg: 'private' }), 'Indexes failed (13)')
  assert.equal(startupDiagnostic('Listener', { code: 'private' }), 'Listener failed (unclassified error)')
})
