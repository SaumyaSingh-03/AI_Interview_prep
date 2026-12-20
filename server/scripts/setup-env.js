import { randomBytes } from 'node:crypto'
import { readFileSync, writeFileSync } from 'node:fs'

const template = readFileSync(new URL('../.env.example', import.meta.url), 'utf8')
try {
  writeFileSync(new URL('../.env', import.meta.url),
    template.replace(/^JWT_SECRET=$/m, () => 'JWT_SECRET=' + randomBytes(32).toString('hex')),
    { flag: 'wx', mode: 0o600 })
  console.log('Created server/.env for local MongoDB. Keep it private.')
} catch (error) {
  if (error.code !== 'EEXIST') throw error
  console.log('Kept your existing server/.env. Compare its keys with server/.env.example.')
}
