import assert from 'node:assert/strict'
import { once } from 'node:events'
import test from 'node:test'
import { app } from '../src/app.js'

test('public health contract and unknown routes', async (t) => {
  const server = app.listen(0, '127.0.0.1')
  t.after(() => server.close())
  await once(server, 'listening')
  const base = 'http://127.0.0.1:' + server.address().port
  const response = await fetch(base + '/api/v1/health')
  assert.equal(response.status, 200)
  assert.equal(response.headers.get('cache-control'), 'no-store')
  assert.deepEqual(await response.json(), { status: 'ok', service: 'rehearsal-api' })

  const missing = await fetch(base + '/api/health')
  assert.equal(missing.status, 404)
  assert.deepEqual(await missing.json(), {
    error: { code: 'NOT_FOUND', message: 'Route not found' },
  })
})
