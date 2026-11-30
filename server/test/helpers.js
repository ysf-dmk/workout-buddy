import request from 'supertest'
import app from '../src/app.js'
import { query } from '../src/db/pool.js'
import User from '../src/models/user.model.js'

let counter = 0
export const unique = (prefix = 'user') => `${prefix}${Date.now().toString(36)}${process.pid}${counter++}`

export async function register (overrides = {}) {
  const email = overrides.email || `${unique()}@test.dev`
  const res = await request(app).post('/api/auth/register').send({ email, password: 'password123', displayName: overrides.displayName || 'Tester', ...overrides })
  if (res.status !== 201) throw new Error(`register failed ${res.status} ${JSON.stringify(res.body)}`)
  return { token: res.body.token, user: res.body.user, email }
}

export const PROFILE = { goal: 'build_muscle', experience: 'beginner', trainingDays: [1, 3, 5], gym: 'Basic-Fit La Défense', buddyOptIn: true, calorieTarget: 2400 }

export async function userWithProfile (profile = {}, overrides = {}) {
  const u = await register(overrides)
  const res = await api(u.token).put('/api/profile').send({ ...PROFILE, ...profile })
  if (res.status > 201) throw new Error(`profile failed ${res.status} ${JSON.stringify(res.body)}`)
  return u
}

export async function makeAdmin () {
  const u = await register({ displayName: 'Admin' })
  await User.updateOne({ _id: u.user.id }, { role: 'admin' })
  return u
}

export function api (token) {
  const wrap = (method) => (url) => {
    const r = request(app)[method](url)
    return token ? r.set('Authorization', `Bearer ${token}`) : r
  }
  return { get: wrap('get'), post: wrap('post'), put: wrap('put'), patch: wrap('patch'), delete: wrap('delete') }
}

export async function exerciseId (name) {
  const { rows } = await query('SELECT id FROM exercises WHERE name = $1', [name])
  return rows[0].id
}

export async function logWorkout (token, entries, { shared } = {}) {
  const c = api(token)
  const w = await c.post('/api/workouts').send({})
  if (w.status !== 201) throw new Error(`start failed ${w.status} ${JSON.stringify(w.body)}`)
  let workout = w.body
  for (const [exId, sets] of entries) {
    workout = (await c.post(`/api/workouts/${workout.id}/exercises`).send({ exerciseId: exId })).body
    const entry = workout.exercises[workout.exercises.length - 1]
    for (const [reps, weightKg] of sets) await c.post(`/api/workouts/${workout.id}/exercises/${entry.id}/sets`).send({ reps, weightKg })
  }
  const done = await c.post(`/api/workouts/${workout.id}/finish`).send(shared === undefined ? {} : { shared })
  if (done.status !== 200) throw new Error(`finish failed ${done.status} ${JSON.stringify(done.body)}`)
  return done.body
}

export async function backdate (workoutId, isoDate) {
  await query(
    'UPDATE workouts SET started_at = $2::timestamptz - interval \'1 hour\', finished_at = $2::timestamptz WHERE id = $1', [workoutId, isoDate])
}
