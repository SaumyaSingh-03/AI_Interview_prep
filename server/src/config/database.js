import mongoose from 'mongoose'
import { User } from '../modules/users/user.model.js'

export async function connectDatabase(uri) {
  try {
    await mongoose.connect(uri, {
      serverSelectionTimeoutMS: 5000, connectTimeoutMS: 5000, socketTimeoutMS: 10000,
      maxPoolSize: 10, autoIndex: false,
    })
    await User.createIndexes()
  } catch {
    await mongoose.disconnect()
    throw Error('MongoDB unavailable. Check MONGODB_URI, service, network access, credentials and unique email index permissions.')
  }
}

export const disconnectDatabase = () => mongoose.disconnect()

export function databaseReady() {
  return mongoose.connection.readyState === 1
}
