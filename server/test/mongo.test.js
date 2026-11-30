import { describe, it, expect, beforeAll, afterAll, beforeEach } from 'vitest'
import { getDb } from '../src/db/mongo.js'
import { connectTestDb, clearTestDb, disconnectTestDb } from './mongo-helpers.js'

describe('MongoDB connection', () => {
  beforeAll(connectTestDb)
  afterAll(disconnectTestDb)
  beforeEach(clearTestDb)

  it('connects to the test database', () => {
    expect(getDb().databaseName).toBe('workout_buddy_test')
  })

  it('writes and reads a document', async () => {
    const col = getDb().collection('smoke')
    await col.insertOne({ name: 'ping' })
    expect(await col.countDocuments()).toBe(1)
  })

  it('clears collections between tests', async () => {
    expect(await getDb().collection('smoke').countDocuments()).toBe(0)
  })
})
