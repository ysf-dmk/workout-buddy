import { describe, it, expect } from 'vitest'
import { api, backdate, exerciseId, logWorkout, register, userWithProfile } from './helpers.js'

describe('Workout logging', () => {
  it('starts an empty workout, adds exercises and logs, edits and removes sets', async () => {
    const { token } = await userWithProfile()
    const c = api(token)
    const start = await c.post('/api/workouts').send({ name: 'Push day' })
    expect(start.status).toBe(201)
    expect(start.body.exercises).toEqual([])
    const id = start.body.id
    expect((await c.post('/api/workouts').send({})).status).toBe(409)
    expect((await c.get('/api/workouts/active')).body.id).toBe(id)

    const bench = await exerciseId('Barbell Bench Press')
    const added = await c.post(`/api/workouts/${id}/exercises`).send({ exerciseId: bench })
    expect(added.status).toBe(201)
    const entry = added.body.exercises[0].id
    const s1 = await c.post(`/api/workouts/${id}/exercises/${entry}/sets`).send({ reps: 8, weightKg: 60 })
    expect(s1.status).toBe(201)
    expect(s1.body).toMatchObject({ reps: 8, weightKg: 60 })
    const s2 = await c.post(`/api/workouts/${id}/exercises/${entry}/sets`).send({ reps: 6, weightKg: 60 })
    const edit = await c.put(`/api/workouts/${id}/sets/${s2.body.id}`).send({ reps: 7 })
    expect(edit.body).toMatchObject({ reps: 7, weightKg: 60 })
    expect((await c.delete(`/api/workouts/${id}/sets/${s2.body.id}`)).status).toBe(204)
    expect((await c.delete(`/api/workouts/${id}/sets/${s2.body.id}`)).status).toBe(404)
    expect((await c.post(`/api/workouts/${id}/exercises/${entry}/sets`).send({ reps: -1 })).status).toBe(400)

    const row = await c.post(`/api/workouts/${id}/exercises`).send({ exerciseId: await exerciseId('Barbell Row') })
    const rowEntry = row.body.exercises[1].id
    expect((await c.delete(`/api/workouts/${id}/exercises/${rowEntry}`)).status).toBe(204)

    const renamed = await c.put(`/api/workouts/${id}`).send({ name: 'Chest', shared: false })
    expect(renamed.body).toMatchObject({ name: 'Chest', shared: false })

    const finished = await c.post(`/api/workouts/${id}/finish`).send({})
    expect(finished.status).toBe(200)
    expect(finished.body.workout.finishedAt).toBeTruthy()
    expect(finished.body.workout.setCount).toBe(1)
    expect((await c.get('/api/workouts/active')).status).toBe(404)
  })

  it('refuses to finish an empty workout and locks sets once finished', async () => {
    const { token } = await userWithProfile()
    const c = api(token)
    const w = (await c.post('/api/workouts').send({})).body
    expect((await c.post(`/api/workouts/${w.id}/finish`).send({})).status).toBe(400)
    await c.delete(`/api/workouts/${w.id}`)
    const done = await logWorkout(token, [[await exerciseId('Push-up'), [[15, 0]]]])
    const setId = done.workout.exercises[0].sets[0].id
    expect((await c.put(`/api/workouts/${done.workout.id}/sets/${setId}`).send({ reps: 20 })).status).toBe(409)
    expect((await c.post(`/api/workouts/${done.workout.id}/finish`).send({})).status).toBe(409)
  })

  it('lists history newest first and shows a workout with its sets', async () => {
    const { token } = await userWithProfile()
    const squat = await exerciseId('Back Squat')
    const first = await logWorkout(token, [[squat, [[5, 80], [5, 80]]]])
    const second = await logWorkout(token, [[squat, [[5, 85]]]])
    const history = await api(token).get('/api/workouts')
    expect(history.body.map((w) => w.id).slice(0, 2)).toEqual([second.workout.id, first.workout.id])
    expect(history.body[1]).toMatchObject({ setCount: 2, volumeKg: 800, exerciseNames: ['Back Squat'] })
    const detail = await api(token).get(`/api/workouts/${first.workout.id}`)
    expect(detail.body.exercises[0].sets).toEqual([expect.objectContaining({ reps: 5, weightKg: 80 }), expect.objectContaining({ reps: 5, weightKg: 80 })])
  })

  it('filters workout history between from and to dates', async () => {
    const { token } = await userWithProfile()
    const squat = await exerciseId('Back Squat')

    const first = await logWorkout(token, [[squat, [[5, 80]]]])
    const second = await logWorkout(token, [[squat, [[5, 85]]]])
    const third = await logWorkout(token, [[squat, [[5, 90]]]])

    await backdate(first.workout.id, '2026-01-05T12:00:00.000Z')
    await backdate(second.workout.id, '2026-01-15T12:00:00.000Z')
    await backdate(third.workout.id, '2026-01-25T12:00:00.000Z')

    const history = await api(token).get('/api/workouts?from=2026-01-10&to=2026-01-20')

    expect(history.status).toBe(200)
    expect(history.body.map((w) => w.id)).toEqual([second.workout.id])
  })

  it('filters workout history using only the from date', async () => {
    const { token } = await userWithProfile()
    const squat = await exerciseId('Back Squat')

    const first = await logWorkout(token, [[squat, [[5, 80]]]])
    const second = await logWorkout(token, [[squat, [[5, 85]]]])

    await backdate(first.workout.id, '2026-01-05T12:00:00.000Z')
    await backdate(second.workout.id, '2026-01-25T12:00:00.000Z')

    const history = await api(token).get('/api/workouts?from=2026-01-10')

    expect(history.status).toBe(200)
    expect(history.body.map((w) => w.id)).toEqual([second.workout.id])
  })

  it('returns 400 for an invalid date filter', async () => {
    const { token } = await userWithProfile()

    const response = await api(token).get('/api/workouts?from=2026-02-30')

    expect(response.status).toBe(400)
  })

  it('does not let users see or change other people\'s workouts', async () => {
    const a = await userWithProfile()
    const b = await register()
    const done = await logWorkout(a.token, [[await exerciseId('Plank'), [[60, 0]]]])
    expect((await api(b.token).get(`/api/workouts/${done.workout.id}`)).status).toBe(404)
    expect((await api(b.token).delete(`/api/workouts/${done.workout.id}`)).status).toBe(404)
    expect((await api(b.token).put(`/api/workouts/${done.workout.id}`).send({ name: 'x' })).status).toBe(404)
  })

  it('shows last time and target hints while logging', async () => {
    const { token } = await userWithProfile()
    const ohp = await exerciseId('Overhead Press')
    await logWorkout(token, [[ohp, [[8, 40], [8, 40]]]])
    const c = api(token)
    const w = (await c.post('/api/workouts').send({})).body
    const added = await c.post(`/api/workouts/${w.id}/exercises`).send({ exerciseId: ohp })
    expect(added.body.exercises[0].lastTime).toEqual([{ reps: 8, weightKg: 40 }, { reps: 8, weightKg: 40 }])
    expect(added.body.exercises[0].target).toEqual({ sets: 2, reps: 8, weightKg: 40 })
    await c.delete(`/api/workouts/${w.id}`)
  })
})

describe('Templates', () => {
  it('saves a workout as a template, starts from it, renames and deletes it', async () => {
    const { token } = await userWithProfile()
    const c = api(token)
    const [bench, row] = [await exerciseId('Barbell Bench Press'), await exerciseId('Barbell Row')]
    const done = await logWorkout(token, [[bench, [[8, 60], [8, 60], [8, 60]]], [row, [[10, 50]]]])
    const t = await c.post(`/api/templates/from-workout/${done.workout.id}`).send({ name: 'Upper A' })
    expect(t.status).toBe(201)
    expect(t.body.exercises.map((e) => [e.exerciseId, e.targetSets])).toEqual([[bench, 3], [row, 1]])

    const started = await c.post('/api/workouts').send({ templateId: t.body.id })
    expect(started.status).toBe(201)
    expect(started.body.name).toBe('Upper A')
    expect(started.body.exercises.map((e) => e.exerciseId)).toEqual([bench, row])
    await c.delete(`/api/workouts/${started.body.id}`)

    const renamed = await c.put(`/api/templates/${t.body.id}`).send({ name: 'Upper body A', exercises: [{ exerciseId: row, targetSets: 4 }] })
    expect(renamed.body.name).toBe('Upper body A')
    expect(renamed.body.exercises).toHaveLength(1)
    expect((await c.get('/api/templates')).body.map((x) => x.id)).toContain(t.body.id)
    expect((await c.get(`/api/templates/${t.body.id}`)).status).toBe(200)
    expect((await c.delete(`/api/templates/${t.body.id}`)).status).toBe(204)
    expect((await c.get(`/api/templates/${t.body.id}`)).status).toBe(404)
    expect((await c.put(`/api/templates/${t.body.id}`).send({ name: 'x' })).status).toBe(404)
    expect((await c.delete(`/api/templates/${t.body.id}`)).status).toBe(404)
  })

  it('creates a template directly and validates it', async () => {
    const { token } = await register()
    const c = api(token)
    expect((await c.post('/api/templates').send({ name: 'Empty', exercises: [] })).status).toBe(400)
    expect((await c.post('/api/templates').send({ name: 'Bad', exercises: [{ exerciseId: 999999 }] })).status).toBe(404)
    const ok = await c.post('/api/templates').send({ name: 'Legs', exercises: [{ exerciseId: await exerciseId('Back Squat') }] })
    expect(ok.status).toBe(201)
    expect(ok.body.exercises[0].targetSets).toBe(3)
    expect((await c.post('/api/workouts').send({ templateId: 999999 })).status).toBe(404)
    expect((await c.post('/api/templates/from-workout/999999').send({ name: 'x' })).status).toBe(404)
  })

  it('duplicates a template with POST /api/templates/:id/duplicate', async () => {
    const { token } = await register()
    const c = api(token)
    const legs = await c.post('/api/templates').send({ name: 'Legs', exercises: [{ exerciseId: await exerciseId('Back Squat'), targetSets: 5 }] })
    const copy = await c.post(`/api/templates/${legs.body.id}/duplicate`)
    expect(copy.status).toBe(201)
    expect(copy.body.id).not.toBe(legs.body.id)
    expect(copy.body.name).toBe('Legs (copy)')
    expect(copy.body.exercises.map((e) => [e.name, e.targetSets])).toEqual([['Back Squat', 5]])
    expect((await c.get('/api/templates')).body).toHaveLength(2)
  })

  it('returns 404 when duplicating a missing or someone else\'s template', async () => {
    const owner = await register()
    const other = await register()
    const t = await api(owner.token).post('/api/templates').send({ name: 'Mine', exercises: [{ exerciseId: await exerciseId('Back Squat') }] })
    expect((await api(other.token).post(`/api/templates/${t.body.id}/duplicate`)).status).toBe(404)
    expect((await api(owner.token).post('/api/templates/999999/duplicate')).status).toBe(404)
  })
})
