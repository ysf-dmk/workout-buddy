import { describe, it, expect } from 'vitest'
import { api, exerciseId, logWorkout, register, userWithProfile } from '../helpers.js'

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
