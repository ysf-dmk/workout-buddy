import fs from 'node:fs/promises'
import os from 'node:os'
import path from 'node:path'

let server
let mongoServer

export async function setup () {
  process.env.NODE_ENV = 'test'
  process.env.JWT_SECRET = 'test-secret'
  process.env.JOB_SECRET = 'job-secret'
  if (!process.env.TEST_DATABASE_URL) {
    const { default: EmbeddedPostgres } = await import('embedded-postgres')
    const dir = await fs.mkdtemp(path.join(os.tmpdir(), 'wb-pg-'))
    const port = 55000 + Math.floor(Math.random() * 5000)
    server = new EmbeddedPostgres({ databaseDir: dir, user: 'postgres', password: 'postgres', port, persistent: false, onLog: () => {}, onError: () => {} })
    await server.initialise()
    await server.start()
    await server.createDatabase('workout_buddy_test')
    process.env.TEST_DATABASE_URL = `postgres://postgres:postgres@localhost:${port}/workout_buddy_test`
  }
  if (process.env.TEST_MONGO_URI) {
    process.env.MONGO_URI = process.env.TEST_MONGO_URI
  } else {
    const { MongoMemoryServer } = await import('mongodb-memory-server')
    mongoServer = await MongoMemoryServer.create()
    process.env.MONGO_URI = mongoServer.getUri('workout_buddy_test')
  }
  process.env.DATABASE_URL = process.env.TEST_DATABASE_URL
  const { migrate } = await import('../src/db/migrate.js')
  const { seedExercises } = await import('../src/db/seed.js')
  const { closePool } = await import('../src/db/pool.js')
  await migrate()
  await seedExercises()
  await closePool()
}

export async function teardown () {
  if (server) await server.stop()
  if (mongoServer) await mongoServer.stop()
}
