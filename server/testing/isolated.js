import { MongoMemoryServer } from 'mongodb-memory-server-core'
import { existsSync } from 'node:fs'
import { execFileSync } from 'node:child_process'
import { join } from 'node:path'

export async function isolatedMongo() {
  const installed = join(process.env.ProgramFiles ?? 'C:/Program Files',
    'MongoDB', 'Server', '8.2', 'bin', 'mongod.exe')
  const systemBinary = process.env.MONGOMS_SYSTEM_BINARY ||
    (process.platform === 'win32' && existsSync(installed) ? installed : undefined)
  const version = systemBinary && execFileSync(systemBinary, ['--version'], {
    encoding: 'utf8', windowsHide: true,
  }).match(/db version v([\d.]+)/)?.[1]
  return MongoMemoryServer.create({
    binary: systemBinary ? { systemBinary, version } : {},
    instance: { ip: '127.0.0.1', launchTimeout: 60000 },
  })
}
