import { mkdtemp } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import EmbeddedPostgres from 'embedded-postgres'
import request from 'supertest'
import { afterAll, beforeAll, describe, expect, it, vi } from 'vitest'
import app from '../../src/app.js'
import { migrate } from '../../src/db/migrate.js'
import { closePool, query } from '../../src/db/pool.js'
import { seedExercises } from '../../src/db/seed.js'
import { HttpError } from '../../src/lib/http.js'

let userId
let postgres
const previousDatabaseUrl = process.env.DATABASE_URL

// Fixed numeric sessions (one admin, one user) so these tests do not depend on the auth routes.
vi.mock('../../src/middleware/auth.js', async (importOriginal) => ({
  ...await importOriginal(),
  requireAuth (req, _res, next) {
    const header = req.get('authorization')
    if (header !== 'Bearer exercise-admin' && header !== 'Bearer exercise-user') {
      return next(new HttpError(401, 'Authentication required'))
    }
    req.user = { id: userId, role: header === 'Bearer exercise-admin' ? 'admin' : 'user' }
    next()
  }
}))

beforeAll(async () => {
  const port = 55000 + Math.floor(Math.random() * 5000)
  postgres = new EmbeddedPostgres({
    databaseDir: await mkdtemp(join(tmpdir(), 'wb-exercises-')),
    user: 'postgres',
    password: 'postgres',
    port,
    persistent: false,
    onLog: () => {},
    onError: () => {}
  })
  await postgres.initialise()
  await postgres.start()
  await postgres.createDatabase('exercise_test')
  process.env.DATABASE_URL = `postgres://postgres:postgres@localhost:${port}/exercise_test`
  await migrate()
  await seedExercises()
  const { rows } = await query(
    'INSERT INTO users (email, password_hash, display_name) VALUES ($1, $2, $3) RETURNING id',
    ['exercise@test.dev', 'unused', 'Exercise Tester']
  )
  userId = rows[0].id
}, 120000)

afterAll(async () => {
  try {
    await closePool()
    await postgres?.stop()
  } finally {
    if (previousDatabaseUrl === undefined) delete process.env.DATABASE_URL
    else process.env.DATABASE_URL = previousDatabaseUrl
  }
}, 120000)

function api (token) {
  const client = request(app)
  const authenticated = (method) => (path) => client[method](path).set('Authorization', `Bearer ${token}`)
  return { get: authenticated('get'), post: authenticated('post'), put: authenticated('put'), delete: authenticated('delete') }
}

describe('Exercise library', () => {
  it('lists the seeded library and filters by muscle group, equipment and name', async () => {
    const token = 'exercise-user'
    const all = await api(token).get('/api/exercises')

    expect((await request(app).get('/api/exercises')).status).toBe(401)
    expect(all.status).toBe(200)
    expect(all.body.length).toBeGreaterThanOrEqual(40)

    const chest = await api(token)
      .get('/api/exercises?muscle=chest&equipment=barbell')

    expect(chest.body.length).toBeGreaterThan(0)
    expect(chest.body.every((e) => e.muscleGroup === 'chest' && e.equipment === 'barbell')).toBe(true)

    const search = await api(token).get('/api/exercises?q=squat')
    expect(search.body.map((e) => e.name)).toContain('Back Squat')

    const fr = await api(token).get('/api/exercises?q=traction')
    expect(fr.body.map((e) => e.name)).toContain('Pull-up')

    const filters = await api(token).get('/api/exercises/filters')
    expect(filters.body.muscleGroups).toContain('legs')
  })

  it('shows one exercise with its description, and 404 for unknown ids', async () => {
    const token = 'exercise-user'
    const { rows: [{ id }] } = await query('SELECT id FROM exercises WHERE name = $1', ['Deadlift'])
    const res = await api(token).get(`/api/exercises/${id}`)

    expect(res.status).toBe(200)
    expect(res.body.description.length).toBeGreaterThan(20)
    expect(res.body.descriptionFr).toBeTruthy()
    expect((await api(token).get('/api/exercises/999999')).status).toBe(404)
    expect((await api(token).get('/api/exercises/abc')).status).toBe(404)
  })

  it('only lets administrators add, edit and remove exercises', async () => {
    const user = { token: 'exercise-user' }
    const admin = { token: 'exercise-admin' }
    const body = {
      name: 'Zercher Squat',
      description: 'Hold the bar in the crook of your elbows and squat.',
      muscleGroup: 'legs',
      equipment: 'barbell',
      videoUrl: 'https://www.youtube.com/watch?v=abc123'
    }

    expect((await api(user.token).post('/api/exercises').send(body)).status).toBe(403)

    const created = await api(admin.token).post('/api/exercises').send(body)
    expect(created.status).toBe(201)
    expect((await api(user.token).get(`/api/exercises/${created.body.id}`)).status).toBe(200)

    const invalid = await api(admin.token)
      .post('/api/exercises')
      .send({ ...body, videoUrl: 'https://evil.example/video' })

    expect(invalid.status).toBe(400)

    const edited = await api(admin.token)
      .put(`/api/exercises/${created.body.id}`)
      .send({ name: 'Zercher Squat (barbell)' })

    expect(edited.status).toBe(200)
    expect(edited.body.name).toBe('Zercher Squat (barbell)')
    expect((await api(admin.token).put(`/api/exercises/${created.body.id}`).send({})).status).toBe(200)
    expect((await api(user.token).delete(`/api/exercises/${created.body.id}`)).status).toBe(403)
    expect((await api(admin.token).delete(`/api/exercises/${created.body.id}`)).status).toBe(204)
    expect((await api(admin.token).delete(`/api/exercises/${created.body.id}`)).status).toBe(404)
    expect((await api(admin.token).put('/api/exercises/999999').send({ name: 'Nope nope' })).status).toBe(404)
  })

  it('removing an exercise keeps the workouts that already used it', async () => {
    const admin = { token: 'exercise-admin' }
    const user = { token: 'exercise-user' }

    const created = await api(admin.token).post('/api/exercises').send({
      name: 'Temp Move',
      description: 'A temporary exercise for testing.',
      muscleGroup: 'core',
      equipment: 'other'
    })

    expect(created.status).toBe(201)
    const client = api(user.token)
    const started = await client.post('/api/workouts').send({})
    expect(started.status).toBe(201)
    const workoutId = started.body.id
    const added = await client.post(`/api/workouts/${workoutId}/exercises`).send({ exerciseId: created.body.id })
    expect(added.status).toBe(201)
    const entryId = added.body.exercises[0].id
    const set = await client.post(`/api/workouts/${workoutId}/exercises/${entryId}/sets`).send({ reps: 10, weightKg: 0 })
    expect(set.status).toBe(201)
    expect((await client.post(`/api/workouts/${workoutId}/finish`).send({ shared: false })).status).toBe(200)
    await api(admin.token).delete(`/api/exercises/${created.body.id}`)

    const list = await api(user.token).get('/api/exercises?q=Temp Move')
    expect(list.body).toHaveLength(0)
    const archived = await api(admin.token).get(`/api/exercises/${created.body.id}`)
    expect(archived.status).toBe(200)
    expect(archived.body.archived).toBe(true)
    expect((await api(user.token).get(`/api/exercises/${created.body.id}`)).status).toBe(404)

    const workout = await api(user.token).get(`/api/workouts/${workoutId}`)
    expect(workout.status).toBe(200)
    expect(workout.body.exercises[0].name).toBe('Temp Move')
  })

  it('rejects duplicate names on create, ignoring case and archived exercises', async () => {
    const admin = { token: 'exercise-admin' }
    const body = {
      name: 'Duplicate Create Test',
      description: 'An exercise used to test duplicate names.',
      muscleGroup: 'core',
      equipment: 'bodyweight'
    }

    const created = await api(admin.token)
      .post('/api/exercises')
      .send(body)

    expect(created.status).toBe(201)

    const duplicate = await api(admin.token)
      .post('/api/exercises')
      .send({ ...body, name: 'DUPLICATE CREATE TEST' })

    expect(duplicate.status).toBe(409)
    expect(duplicate.body.error)
      .toBe('An exercise with this name already exists')

    const list = await api(admin.token)
      .get('/api/exercises?q=Duplicate%20Create%20Test')

    expect(list.body).toHaveLength(1)

    const archived = await api(admin.token)
      .delete(`/api/exercises/${created.body.id}`)

    expect(archived.status).toBe(204)

    const reused = await api(admin.token)
      .post('/api/exercises')
      .send({ ...body, name: 'DUPLICATE CREATE TEST' })

    expect(reused.status).toBe(201)
    expect(reused.body.id).not.toBe(created.body.id)
  })

  it('rejects renaming to another active name but allows its own or an archived name', async () => {
    const admin = { token: 'exercise-admin' }
    const body = {
      name: 'Rename Target Test',
      description: 'An exercise used to test duplicate names.',
      muscleGroup: 'core',
      equipment: 'bodyweight'
    }

    const target = await api(admin.token)
      .post('/api/exercises')
      .send(body)

    const source = await api(admin.token)
      .post('/api/exercises')
      .send({ ...body, name: 'Rename Source Test' })

    expect(target.status).toBe(201)
    expect(source.status).toBe(201)

    const duplicate = await api(admin.token)
      .put(`/api/exercises/${source.body.id}`)
      .send({ name: 'RENAME TARGET TEST' })

    expect(duplicate.status).toBe(409)
    expect(duplicate.body.error)
      .toBe('An exercise with this name already exists')

    const unchanged = await api(admin.token)
      .get(`/api/exercises/${source.body.id}`)

    expect(unchanged.status).toBe(200)
    expect(unchanged.body.name).toBe('Rename Source Test')

    const sameName = await api(admin.token)
      .put(`/api/exercises/${source.body.id}`)
      .send({ name: 'RENAME SOURCE TEST' })

    expect(sameName.status).toBe(200)
    expect(sameName.body.name).toBe('RENAME SOURCE TEST')

    const archived = await api(admin.token)
      .delete(`/api/exercises/${target.body.id}`)

    expect(archived.status).toBe(204)

    const reused = await api(admin.token)
      .put(`/api/exercises/${source.body.id}`)
      .send({ name: 'RENAME TARGET TEST' })

    expect(reused.status).toBe(200)
    expect(reused.body.name).toBe('RENAME TARGET TEST')
  })
})
