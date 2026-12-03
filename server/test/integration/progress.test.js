import { describe, it, expect } from 'vitest'
import { api, backdate, exerciseId, logWorkout, userWithProfile } from '../helpers.js'

describe('Progress tracking', () => {
  it('shows a chart series per exercise and an empty state when there is no data', async () => {
    const { token } = await userWithProfile()
    const squat = await exerciseId('Back Squat')
    const empty = await api(token).get(`/api/progress/exercises/${squat}`)
    expect(empty.status).toBe(200)
    expect(empty.body.series).toEqual([])
    expect(empty.body.record).toBeNull()
    await logWorkout(token, [[squat, [[5, 80], [5, 80]]]])
    await logWorkout(token, [[squat, [[5, 85], [3, 90]]]])
    const res = await api(token).get(`/api/progress/exercises/${squat}`)
    expect(res.body.series).toHaveLength(2)
    expect(res.body.series[1]).toMatchObject({ topWeightKg: 90, topReps: 3, volumeKg: 695 })
    expect(res.body.series[1].estimatedOneRepMaxKg).toBeGreaterThan(90)
    expect((await api(token).get('/api/progress/exercises/999999')).status).toBe(404)
  })

  it('tracks personal records and reports new ones when a workout beats them', async () => {
    const { token } = await userWithProfile()
    const bench = await exerciseId('Barbell Bench Press')
    const first = await logWorkout(token, [[bench, [[8, 60]]]])
    expect(first.newRecords).toEqual([])
    const second = await logWorkout(token, [[bench, [[8, 62.5]]]])
    expect(second.newRecords).toEqual([expect.objectContaining({ exerciseId: bench, weightKg: 62.5, reps: 8, previous: { weightKg: 60, reps: 8 } })])
    const same = await logWorkout(token, [[bench, [[6, 62.5]]]])
    expect(same.newRecords).toEqual([])
    const records = await api(token).get('/api/progress/records')
    expect(records.body.find((r) => r.exerciseId === bench)).toMatchObject({ weightKg: 62.5, reps: 8 })
    const list = await api(token).get('/api/progress/exercises')
    expect(list.body.find((e) => e.exerciseId === bench)).toMatchObject({ sessions: 3, record: expect.objectContaining({ weightKg: 62.5 }) })
  })

  it('computes the streak from planned training days', async () => {
    const { token } = await userWithProfile({ trainingDays: [0, 1, 2, 3, 4, 5, 6] })
    const plank = await exerciseId('Plank')
    const today = new Date()
    for (const back of [2, 1]) {
      const d = new Date(today.getTime() - back * 86400000)
      d.setUTCHours(12, 0, 0, 0)
      const w = await logWorkout(token, [[plank, [[30, 0]]]])
      await backdate(w.workout.id, d.toISOString())
    }
    const before = await api(token).get('/api/progress/summary')
    expect(before.body.streak).toBe(2)
    expect(before.body.trainedToday).toBe(false)
    expect(before.body.plannedToday).toBe(true)
    expect(before.body.joined).toMatch(/^\d{4}-\d{2}-\d{2}$/)
    await logWorkout(token, [[plank, [[30, 0]]]])
    const after = await api(token).get('/api/progress/summary')
    expect(after.body).toMatchObject({ streak: 3, trainedToday: true })
    expect(after.body.last7Days.workouts).toBe(3)
    expect(after.body.recentDays).toHaveLength(3)
  })
})
