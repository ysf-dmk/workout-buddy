import 'dotenv/config'
import EmbeddedPostgres from 'embedded-postgres'
import fs from 'node:fs'
import path from 'node:path'

const dir = path.resolve('.pgdata')
const port = Number(process.env.PGPORT) || 5433
const pg = new EmbeddedPostgres({ databaseDir: dir, user: 'postgres', password: 'postgres', port, persistent: true, onLog: () => {} })

if (!fs.existsSync(path.join(dir, 'PG_VERSION'))) await pg.initialise()
await pg.start()
try { await pg.createDatabase('workout_buddy') } catch {}
console.log(`Postgres is running. Use DATABASE_URL=postgres://postgres:postgres@localhost:${port}/workout_buddy`)
console.log('Press Ctrl+C to stop.')
const stop = async () => { await pg.stop(); process.exit(0) }
process.on('SIGINT', stop)
process.on('SIGTERM', stop)
