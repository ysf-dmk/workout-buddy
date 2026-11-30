import { mkdtemp } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import EmbeddedPostgres from 'embedded-postgres'

let postgres

export async function setup () {
  process.env.NODE_ENV = 'test'
  process.env.JWT_SECRET = 'test-secret'

  const port = 55000 + Math.floor(Math.random() * 5000)
  postgres = new EmbeddedPostgres({
    databaseDir: await mkdtemp(join(tmpdir(), 'wb-buddies-')),
    user: 'postgres',
    password: 'postgres',
    port,
    persistent: false
  })
  await postgres.initialise()
  await postgres.start()
  await postgres.createDatabase('buddy_test')
  process.env.DATABASE_URL = `postgres://postgres:postgres@localhost:${port}/buddy_test`

  const { migrate } = await import('../src/db/migrate.js')
  const { seedExercises } = await import('../src/db/seed.js')
  const { closePool } = await import('../src/db/pool.js')
  try {
    await migrate()
    await seedExercises()
  } finally {
    await closePool()
  }
}

export async function teardown () {
  await postgres?.stop()
}
