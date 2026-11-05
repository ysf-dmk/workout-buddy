import 'dotenv/config'
import { createApp } from '../src/app.js'
import { migrate } from '../src/db/migrate.js'
import { seedExercises } from '../src/db/seed.js'
import { closePool, query } from '../src/db/pool.js'

await migrate()
await seedExercises()
const server = createApp().listen(0)
const base = `http://127.0.0.1:${server.address().port}/api`

async function call (method, path, token, body) {
  const res = await fetch(base + path, { method, headers: { 'content-type': 'application/json', ...(token && { authorization: `Bearer ${token}` }) }, body: body && JSON.stringify(body) })
  const data = res.status === 204 ? null : await res.json()
  if (!res.ok) throw new Error(`${method} ${path} ${res.status} ${JSON.stringify(data)}`)
  return data
}

async function user (email, displayName, profile, role = 'user') {
  await query('DELETE FROM users WHERE email = $1', [email])
  const { token, user } = await call('POST', '/auth/register', null, { email, password: 'password123', displayName, timezone: 'Europe/Paris' })
  if (role === 'admin') await query('UPDATE users SET role = \'admin\' WHERE id = $1', [user.id])
  await query('UPDATE users SET created_at = now() - interval \'60 days\' WHERE id = $1', [user.id])
  await call('PUT', '/profile', token, profile)
  return { token, id: user.id }
}

const ex = async (name) => (await query('SELECT id FROM exercises WHERE name = $1', [name])).rows[0].id

async function workout (u, name, daysAgo, plan, shared = true) {
  const w = await call('POST', '/workouts', u.token, { name })
  for (const [exercise, sets] of plan) {
    const added = await call('POST', `/workouts/${w.id}/exercises`, u.token, { exerciseId: await ex(exercise) })
    const entry = added.exercises[added.exercises.length - 1]
    for (const [reps, weightKg] of sets) await call('POST', `/workouts/${w.id}/exercises/${entry.id}/sets`, u.token, { reps, weightKg })
  }
  const done = await call('POST', `/workouts/${w.id}/finish`, u.token, { shared })
  const end = new Date(Date.now() - daysAgo * 86400000)
  end.setHours(18, 30, 0, 0)
  await query('UPDATE workouts SET started_at = $2::timestamptz - interval \'62 minutes\', finished_at = $2 WHERE id = $1', [w.id, end])
  await query('UPDATE targets SET updated_at = LEAST(updated_at, $2) WHERE user_id = $1', [u.id, end])
  return done
}

const today = new Date()
const dow = today.getDay()
const days = [1, 3, 5]
const joe = await user('joe@demo.dev', 'Joe', { goal: 'build_muscle', experience: 'intermediate', trainingDays: days, gym: 'Basic-Fit La Défense', buddyOptIn: true, calorieTarget: 2600 }, 'admin')
const sara = await user('sara@demo.dev', 'Sara', { goal: 'build_muscle', experience: 'intermediate', trainingDays: [1, 3, 6], gym: 'Basic-Fit La Défense', buddyOptIn: true, calorieTarget: 2100 })
await user('leo@demo.dev', 'Léo', { goal: 'build_muscle', experience: 'beginner', trainingDays: [1, 5], gym: 'Basic-Fit La Défense', buddyOptIn: true })
await user('nina@demo.dev', 'Nina', { goal: 'get_stronger', experience: 'intermediate', trainingDays: [2, 4, 6], gym: 'Fitness Park Courbevoie', buddyOptIn: true })
await user('omar@demo.dev', 'Omar', { goal: 'lose_fat', experience: 'advanced', trainingDays: [0, 3], gym: 'On Air Paris', buddyOptIn: true })

const plannedDaysAgo = []
for (let i = 28; i >= 1; i--) {
  const d = new Date(today.getTime() - i * 86400000)
  if (days.includes(d.getDay())) plannedDaysAgo.push(i)
}
let k = 0
for (const ago of plannedDaysAgo) {
  if (ago === 12) continue
  const step = Math.floor(k / 2)
  const upper = k % 2 === 0
  if (upper) {
    await workout(joe, 'Upper A', ago, [
      ['Barbell Bench Press', [[8, 60 + step * 2.5], [8, 60 + step * 2.5], [8, 60 + step * 2.5]]],
      ['Barbell Row', [[10, 55 + step * 2.5], [10, 55 + step * 2.5], [9, 55 + step * 2.5]]],
      ['Dumbbell Shoulder Press', [[10, 16 + step], [10, 16 + step]]],
      ['Barbell Curl', [[10, 30], [9, 30]]]
    ])
  } else {
    await workout(joe, 'Lower A', ago, [
      ['Back Squat', [[5, 80 + step * 5], [5, 80 + step * 5], [5, 80 + step * 5]]],
      ['Romanian Deadlift', [[8, 70 + step * 5], [8, 70 + step * 5], [7, 70 + step * 5]]],
      ['Leg Press', [[12, 120 + step * 10], [12, 120 + step * 10]]],
      ['Plank', [[60, 0], [45, 0]]]
    ])
  }
  k++
}
for (const ago of [2, 6, 9]) {
  await workout(sara, 'Glutes and back', ago, [['Hip Thrust', [[10, 80], [10, 80], [10, 80]]], ['Lat Pulldown', [[10, 45], [10, 45]]]])
}
const history = await call('GET', '/workouts', joe.token)
for (const name of ['Upper A', 'Lower A']) {
  const w = history.find((x) => x.name === name)
  if (w) await call('POST', `/templates/from-workout/${w.id}`, joe.token, { name })
}
const pending = await call('GET', '/suggestions', joe.token)
for (const s of pending.filter((x) => !['Barbell Bench Press', 'Back Squat'].includes(x.name))) {
  await call('POST', `/suggestions/${s.id}/accept`, joe.token, {})
}
const req = await call('POST', '/buddies/requests', sara.token, { toUserId: joe.id })
await call('POST', `/buddies/requests/${req.id}/accept`, joe.token)
await query('UPDATE buddy_pairs SET created_at = now() - interval \'20 days\' WHERE user_b_id = $1', [joe.id])
await workout(sara, 'Push day', 0, [['Incline Dumbbell Press', [[10, 16], [10, 16], [8, 16]]], ['Lateral Raise', [[15, 6], [15, 6]]]])

for (const [food, g, kcal, p, c, f, h] of [['Oatmeal with banana', 300, 420, 12, 72, 8, 8], ['Chicken, rice and broccoli', 450, 650, 48, 70, 14, 13], ['Greek yogurt', 200, 194, 18, 8, 10, 16]]) {
  const at = new Date(); at.setHours(h, 15, 0, 0)
  if (at < new Date()) await call('POST', '/meals', joe.token, { foodName: food, quantityG: g, calories: kcal, proteinG: p, carbsG: c, fatG: f, eatenAt: at.toISOString() })
}
for (let i = 1; i <= 6; i++) {
  const at = new Date(Date.now() - i * 86400000); at.setHours(13, 0, 0, 0)
  await call('POST', '/meals', joe.token, { foodName: 'Daily meals', quantityG: 1500, calories: 2200 + ((i * 137) % 600), proteinG: 140, carbsG: 250, fatG: 70, eatenAt: at.toISOString() })
}
console.log('Demo data ready. Log in as joe@demo.dev / password123 (admin), or sara@demo.dev.')
console.log(`Joe trains on ${days.join(', ')} (0 = Sunday). Today is weekday ${dow}.`)
server.close()
await closePool()
