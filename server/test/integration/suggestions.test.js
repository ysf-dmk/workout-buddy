import { describe, it, expect } from 'vitest'
import { api, exerciseId, logWorkout, userWithProfile } from '../helpers.js'

describe('Progression suggestions (rule-based)', () => {
  it('suggests a small increase after the target is hit in 2 consecutive sessions', async () => {
    const { token } = await userWithProfile()
    const bench = await exerciseId('Barbell Bench Press')
    const first = await logWorkout(token, [[bench, [[8, 60], [8, 60], [8, 60]]]])
    expect(first.suggestions).toEqual([])
    const second = await logWorkout(token, [[bench, [[8, 60], [8, 60], [8, 60]]]])
    expect(second.suggestions).toEqual([])
    const third = await logWorkout(token, [[bench, [[8, 60], [9, 60], [8, 60]]]])
    expect(third.suggestions).toEqual([expect.objectContaining({ exerciseId: bench, reps: 8, weightKg: 62.5 })])
    const list = await api(token).get('/api/suggestions')
    expect(list.body).toHaveLength(1)
    expect(list.body[0]).toMatchObject({ status: 'pending', suggested: { reps: 8, weightKg: 62.5 }, current: { sets: 3, reps: 8, weightKg: 60 } })
  })

  it('does not suggest anything when the target was missed', async () => {
    const { token } = await userWithProfile()
    const row = await exerciseId('Barbell Row')
    await logWorkout(token, [[row, [[10, 50], [10, 50]]]])
    await logWorkout(token, [[row, [[10, 50], [10, 50]]]])
    const missed = await logWorkout(token, [[row, [[10, 50], [7, 50]]]])
    expect(missed.suggestions).toEqual([])
    expect((await api(token).get('/api/suggestions')).body).toEqual([])
  })

  it('accepts a suggestion with an adjusted value, which becomes the new target', async () => {
    const { token } = await userWithProfile()
    const press = await exerciseId('Dumbbell Shoulder Press')
    for (let i = 0; i < 3; i++) await logWorkout(token, [[press, [[10, 14]]]])
    const [s] = (await api(token).get('/api/suggestions')).body
    expect(s.suggested.weightKg).toBe(15)
    const accepted = await api(token).post(`/api/suggestions/${s.id}/accept`).send({ weightKg: 16 })
    expect(accepted.status).toBe(200)
    expect(accepted.body).toMatchObject({ status: 'accepted', suggested: { weightKg: 16 }, current: { weightKg: 16, reps: 10 } })
    expect((await api(token).post(`/api/suggestions/${s.id}/accept`).send({})).status).toBe(409)
    const target = await api(token).get(`/api/progress/exercises/${press}`)
    expect(target.body.target).toEqual({ sets: 1, reps: 10, weightKg: 16 })
    expect((await api(token).get('/api/suggestions?status=accepted')).body).toHaveLength(1)
  })

  it('dismisses a suggestion so it no longer appears', async () => {
    const { token } = await userWithProfile()
    const pull = await exerciseId('Pull-up')
    for (let i = 0; i < 3; i++) await logWorkout(token, [[pull, [[6, 0], [6, 0]]]])
    const [s] = (await api(token).get('/api/suggestions')).body
    expect(s.suggested).toEqual({ reps: 7, weightKg: 0 })
    expect((await api(token).post(`/api/suggestions/${s.id}/dismiss`)).status).toBe(200)
    expect((await api(token).get('/api/suggestions')).body).toEqual([])
    const again = await logWorkout(token, [[pull, [[6, 0], [6, 0]]]])
    expect(again.suggestions).toEqual([])
    expect((await api(token).post('/api/suggestions/999999/dismiss')).status).toBe(404)
  })

  it('moves the target up when the user beats it on their own, closing the stale suggestion', async () => {
    const { token } = await userWithProfile()
    const rdl = await exerciseId('Romanian Deadlift')
    for (let i = 0; i < 3; i++) await logWorkout(token, [[rdl, [[8, 70], [8, 70]]]])
    expect((await api(token).get('/api/suggestions')).body).toHaveLength(1)
    const jumped = await logWorkout(token, [[rdl, [[8, 80], [8, 80]]]])
    expect(jumped.suggestions).toEqual([])
    expect((await api(token).get('/api/suggestions')).body).toEqual([])
    const p = await api(token).get(`/api/progress/exercises/${rdl}`)
    expect(p.body.target).toEqual({ sets: 2, reps: 8, weightKg: 80 })
    const fewer = await logWorkout(token, [[rdl, [[8, 90]]]])
    expect(fewer.suggestions).toEqual([])
    expect((await api(token).get(`/api/progress/exercises/${rdl}`)).body.target.weightKg).toBe(80)
  })

  it('flags an exercise as plateaued after 4 sessions without progress, and clears it when progress resumes', async () => {
    const { token } = await userWithProfile()
    const curl = await exerciseId('Barbell Curl')
    await logWorkout(token, [[curl, [[10, 30]]]])
    for (let i = 0; i < 4; i++) await logWorkout(token, [[curl, [[9, 30]]]])
    const flagged = await api(token).get(`/api/progress/exercises/${curl}`)
    expect(flagged.body.plateau).toEqual({ plateaued: true, sessionsWithoutProgress: 4 })
    await logWorkout(token, [[curl, [[11, 30]]]])
    const cleared = await api(token).get(`/api/progress/exercises/${curl}`)
    expect(cleared.body.plateau.plateaued).toBe(false)
  })
})
