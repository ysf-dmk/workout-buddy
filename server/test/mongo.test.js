import { describe, it, expect, beforeEach } from 'vitest'
import { getDb } from '../src/db/mongo.js'
import { clearTestDb } from './mongo-helpers.js'

describe('MongoDB connection', () => {
  beforeEach(clearTestDb)

  it('connects to a per-file test database', () => {
    expect(getDb().databaseName).toMatch(/^wb_test_/)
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
