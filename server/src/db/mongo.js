import mongoose from 'mongoose'
import { config } from '../config.js'

export async function connectToDb (uri = config.mongoUri, options = {}) {
  if (!uri) throw new Error('MONGO_URI is not set')
  if (mongoose.connection.readyState === 1) return mongoose.connection
  await mongoose.connect(uri, options)
  await mongoose.syncIndexes()
  console.log(`Connected to MongoDB: ${mongoose.connection.name}`)
  return mongoose.connection
}

export async function disconnectDb () {
  await mongoose.disconnect()
}

export function getDb () {
  return mongoose.connection.db
}
