import mongoose from 'mongoose'
import { connectToDb, disconnectDb } from '../src/db/mongo.js'

export async function connectTestDb () {
  await connectToDb()
}

export async function clearTestDb () {
  const collections = await mongoose.connection.db.collections()
  await Promise.all(collections.map((c) => c.deleteMany({})))
}

export async function disconnectTestDb () {
  await disconnectDb()
}
