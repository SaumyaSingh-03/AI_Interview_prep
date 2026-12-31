import mongoose from 'mongoose'
import { Session } from '../modules/interviews/session.model.js'
import { User } from '../modules/users/user.model.js'
import { startupDiagnostic } from './startup.js'
import { setTimeout as sleep } from 'node:timers/promises'

export async function openConnection(uri, driver = mongoose) {
  const srv = uri.startsWith('mongodb+srv://')
  const options = {
    serverSelectionTimeoutMS: srv ? 20000 : 5000,
    connectTimeoutMS: srv ? 12000 : 5000,
    socketTimeoutMS: 10000, maxPoolSize: 10, autoIndex: false,
  }
  try {
    await driver.connect(uri, options)
  } catch (error) {
    // Server selection already retries internally. Allow one fresh handshake
    // for transient network failures, never for rejected credentials or indexes.
    const transient = ['ECONNRESET', 'ETIMEDOUT', 'ETIMEOUT', 'EAI_AGAIN', 'ESERVFAIL']
    const network = e => e?.name === 'MongoNetworkTimeoutError' ||
      transient.includes(e?.code) || transient.includes(e?.cause?.code)
    const servers = [...(error.reason?.servers?.values() ?? [])]
    if (!srv || !(network(error) || servers.some(s => network(s.error)))) throw error
    await driver.disconnect()
    if (process.env.NODE_ENV === 'development') console.warn(startupDiagnostic('MongoDB handshake', error), 'Retrying once.')
    await sleep(1000)
    await driver.connect(uri, options)
  }
}

export async function connectDatabase(uri) {
  let stage = 'MongoDB connection'
  try {
    await openConnection(uri)
    stage = 'MongoDB indexes'
    await Promise.all([User.createIndexes(), Session.createIndexes()])
  } catch (cause) {
    await mongoose.disconnect()
    const error = Error('MongoDB unavailable. Check MONGODB_URI, service, network access, credentials and account and interview index permissions.')
    error.diagnostic = startupDiagnostic(stage, cause)
    throw error
  }
}

export const disconnectDatabase = () => mongoose.disconnect()

export function databaseReady() {
  return mongoose.connection.readyState === 1
}
