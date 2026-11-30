import 'dotenv/config'
import app from './app.js'
import { config } from './config.js'
import { migrate } from './db/migrate.js'
import { connectToDb } from './db/mongo.js'
import { seedExercises } from './db/seed.js'
import { runDailyChecks } from './services/jobs.js'

await connectToDb()
await migrate()
const seeded = await seedExercises()
if (seeded) console.log(`Seeded ${seeded} exercises`)

app.listen(config.port, () => console.log(`Workout Buddy API listening on http://localhost:${config.port}`))

if (process.env.ENABLE_JOBS !== 'false') {
  const tick = () => runDailyChecks().catch((err) => console.error('Daily checks failed:', err.message))
  setInterval(tick, 60 * 60 * 1000).unref()
  setTimeout(tick, 10000).unref()
}
