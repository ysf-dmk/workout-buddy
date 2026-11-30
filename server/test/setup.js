import mongoose from 'mongoose'
import { afterAll, beforeAll } from 'vitest'
import { connectToDb } from '../src/db/mongo.js'

// One database per test file, so files can run in parallel without seeing each other's data.
const dbName = `wb_test_${process.pid}_${Math.random().toString(36).slice(2, 8)}`

beforeAll(async () => {
  await connectToDb(undefined, { dbName })
})

afterAll(async () => {
  if (mongoose.connection.readyState === 1) await mongoose.connection.dropDatabase()
  await mongoose.disconnect()
})
