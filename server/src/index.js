import { once } from 'node:events'
import { createApp } from './app.js'
import { readConfig } from './config/env.js'
import { startupDiagnostic } from './config/startup.js'
import { connectDatabase, disconnectDatabase } from './config/database.js'

let server
async function stop() {
  if (server?.listening) {
    const closed = once(server, 'close')
    server.close()
    await closed
  }
  await disconnectDatabase()
}

async function start() {
  let config
  try {
    config = readConfig(process.env)
  } catch (error) {
    console.error(error.message)
    process.exitCode = 1
    return
  }
  let stage = 'Database initialization'
  try {
    await connectDatabase(config.uri)
    stage = 'Express configuration'
    const app = createApp(config)
    stage = 'HTTP listener'
    server = app.listen(config.port, config.host)
    await once(server, 'listening')
    console.log('Rehearsal API ready')
    process.once('SIGINT', stop)
    process.once('SIGTERM', stop)
  } catch (error) {
    if ((process.env.NODE_ENV ?? 'development') === 'development') {
      console.error(error.diagnostic ?? startupDiagnostic(stage, error))
      if (error.diagnostic) console.error('Check network stability, Atlas IP access and database grants. Restart the dev command after correcting the issue.')
    }
    console.error(error.code === 'EADDRINUSE' ? 'PORT is already in use. Check existing processes.' :
      'Startup failed. Check MongoDB service, MONGODB_URI, network access, unique email index and PORT.')
    process.exitCode = 1
    await stop()
  }
}

await start()
