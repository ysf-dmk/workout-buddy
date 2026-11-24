import { describe, it, expect } from 'vitest'
import { api, exerciseId, logWorkout, makeAdmin, PROFILE, register, userWithProfile } from './helpers.js'

describe('Training profile', () => {
  it('returns 404 before the profile exists, then creates it with 201 and updates it with 200', async () => {
    const { token } = await register()
    expect((await api(token).get('/api/profile')).status).toBe(404)

    const created = await api(token).put('/api/profile').send({
      ...PROFILE,
      trainingDays: [5, 1, 3, 1]
    })

    expect(created.status).toBe(201)
    expect(created.body.trainingDays).toEqual([1, 3, 5])

    const updated = await api(token).put('/api/profile').send({
      ...PROFILE,
      goal: 'lose_fat',
      gym: 'Home'
    })

    expect(updated.status).toBe(200)
    expect(updated.body).toMatchObject({ goal: 'lose_fat', gym: 'Home' })
    expect((await api(token).get('/api/me')).body.profile.goal).toBe('lose_fat')
  })

  it('requires goal, level, at least one day and a gym', async () => {
    const { token } = await register()
    const res = await api(token).put('/api/profile').send({
      goal: 'fly',
      trainingDays: [],
      gym: ''
    })

    expect(res.status).toBe(400)
    expect(res.body.details.map((d) => d.field)).toEqual(
      expect.arrayContaining(['goal', 'experience', 'trainingDays', 'gym'])
    )
  })
})

describe('Exercise library', () => {
  it('lists the seeded library and filters by muscle group, equipment and name', async () => {
    const { token } = await register()
    const all = await api(token).get('/api/exercises')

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
    const { token } = await register()
    const id = await exerciseId('Deadlift')
    const res = await api(token).get(`/api/exercises/${id}`)

    expect(res.status).toBe(200)
    expect(res.body.description.length).toBeGreaterThan(20)
    expect(res.body.descriptionFr).toBeTruthy()
    expect((await api(token).get('/api/exercises/999999')).status).toBe(404)
    expect((await api(token).get('/api/exercises/abc')).status).toBe(404)
  })

  it('only lets administrators add, edit and remove exercises', async () => {
    const user = await register()
    const admin = await makeAdmin()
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
    const admin = await makeAdmin()
    const user = await userWithProfile()

    const created = await api(admin.token).post('/api/exercises').send({
      name: 'Temp Move',
      description: 'A temporary exercise for testing.',
      muscleGroup: 'core',
      equipment: 'other'
    })

    const done = await logWorkout(user.token, [[created.body.id, [[10, 0]]]])
    await api(admin.token).delete(`/api/exercises/${created.body.id}`)

    const list = await api(user.token).get('/api/exercises?q=Temp Move')
    expect(list.body).toHaveLength(0)
    expect((await api(user.token).get(`/api/exercises/${created.body.id}`)).status).toBe(404)

    const workout = await api(user.token).get(`/api/workouts/${done.workout.id}`)
    expect(workout.status).toBe(200)
    expect(workout.body.exercises[0].name).toBe('Temp Move')
  })

  it('rejects duplicate names on create, ignoring case and archived exercises', async () => {
    const admin = await makeAdmin()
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
    const admin = await makeAdmin()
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
