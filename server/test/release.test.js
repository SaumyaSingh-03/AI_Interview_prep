import test from 'node:test'
import assert from 'node:assert/strict'
import { randomBytes } from 'node:crypto'
import { readConfig } from '../src/config/env.js'
import { createApp } from '../src/app.js'

test('production proxy trust requires an explicit single hop and client hosting is optional', () => {
  const env = { NODE_ENV: 'production', CLIENT_URL: 'https://example.org', PORT: '8123',
    MONGODB_URI: 'mongodb://127.0.0.1:27017/unused', JWT_SECRET: randomBytes(32).toString('hex') }
  const local = readConfig(env)
  assert.equal(local.port, 8123)
  assert.equal(local.serveClient, false)
  assert.equal(createApp(local).get('trust proxy'), false)
  const config = readConfig({ ...env, TRUST_PROXY_HOPS: '1', SERVE_CLIENT: 'true' })
  assert.equal(config.serveClient, true)
  const trust = createApp({ ...config, serveClient: false }).get('trust proxy fn')
  assert.ok(trust('127.0.0.1', 0))
  assert.ok(!trust('127.0.0.1', 1))
  for (const extra of [{ TRUST_PROXY_HOPS: 'true' }, { TRUST_PROXY_HOPS: '2' }, { SERVE_CLIENT: 'yes' },
    { NODE_ENV: 'test', TRUST_PROXY_HOPS: '1' }]) assert.throws(() => readConfig({ ...env, ...extra }))
})
