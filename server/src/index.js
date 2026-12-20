import { once } from 'node:events'
import { createApp } from './app.js'
import { readConfig } from './config/env.js'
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
  try {
    await connectDatabase(config.uri)
    server = createApp(config).listen(config.port, config.host)
    await once(server, 'listening')
    console.log('Rehearsal API ready on port', config.port)
    process.once('SIGINT', stop)
    process.once('SIGTERM', stop)
  } catch (error) {
    console.error(error.code === 'EADDRINUSE' ? 'PORT is already in use. Check existing processes.' :
      'Startup failed. Check MongoDB service, MONGODB_URI, network access, unique email index and PORT.')
    process.exitCode = 1
    await stop()
  }
}

await start()
