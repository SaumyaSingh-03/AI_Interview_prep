import mongoose from 'mongoose'
import { Session } from '../modules/interviews/session.model.js'
import { User } from '../modules/users/user.model.js'

export async function connectDatabase(uri) {
  try {
    await mongoose.connect(uri, {
      serverSelectionTimeoutMS: 5000, connectTimeoutMS: 5000, socketTimeoutMS: 10000,
      maxPoolSize: 10, autoIndex: false,
    })
    await Promise.all([User.createIndexes(), Session.createIndexes()])
  } catch {
    await mongoose.disconnect()
    throw Error('MongoDB unavailable. Check MONGODB_URI, service, network access, credentials and account and interview index permissions.')
  }
}

export const disconnectDatabase = () => mongoose.disconnect()

export function databaseReady() {
  return mongoose.connection.readyState === 1
}
