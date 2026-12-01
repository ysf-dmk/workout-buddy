import { describe, it, expect } from 'vitest'
import { api, exerciseId, logWorkout, register, userWithProfile } from '../helpers.js'

const gym = () => `Gym ${Math.random().toString(36).slice(2)}`

describe('Buddy system', () => {
  it('requires a profile with buddy matching turned on', async () => {
    const noProfile = await register()
    expect((await api(noProfile.token).get('/api/buddies/candidates')).status).toBe(409)
    const optedOut = await userWithProfile({ buddyOptIn: false })
    expect((await api(optedOut.token).get('/api/buddies/candidates')).status).toBe(409)
  })

  it('ranks opted-in candidates by compatibility and hides people who opted out', async () => {
    const g = gym()
    const me = await userWithProfile({ gym: g, goal: 'get_stronger', experience: 'intermediate', trainingDays: [1, 3, 5] })
    const best = await userWithProfile({ gym: g, goal: 'get_stronger', experience: 'intermediate', trainingDays: [1, 3, 5] }, { displayName: 'Best Match' })
    const weak = await userWithProfile({ gym: 'Elsewhere', goal: 'lose_fat', experience: 'beginner', trainingDays: [0] }, { displayName: 'Weak Match' })
    const hidden = await userWithProfile({ buddyOptIn: false, gym: g })
    const res = await api(me.token).get('/api/buddies/candidates')
    expect(res.status).toBe(200)
    const ids = res.body.map((c) => c.userId)
    expect(ids).not.toContain(hidden.user.id)
    expect(ids).not.toContain(me.user.id)
    expect(ids[0]).toBe(best.user.id)
    expect(ids.indexOf(weak.user.id)).not.toBe(0)
    const top = res.body.find((c) => c.userId === best.user.id)
    expect(top).toMatchObject({ displayName: 'Best Match', percent: 100, matches: { sameGoal: true, sameLevel: true, sharedDays: 3, sameGym: true } })
    expect(top).not.toHaveProperty('gym')
    expect(top).not.toHaveProperty('email')
  })

  it('pairs two users only after the request is accepted, shares only shared workouts, and lets either end it', async () => {
    const g = gym()
    const a = await userWithProfile({ gym: g }, { displayName: 'Alice' })
    const b = await userWithProfile({ gym: g }, { displayName: 'Bob' })
    const c = await userWithProfile({ gym: g })
    // This test checks immediate delivery, independent of the time of day.
    const settings = { enabled: true, maxPerDay: 3, quietStart: '00:00', quietEnd: '00:00' }
    await api(a.token).put('/api/notifications/settings').send(settings)
    await api(b.token).put('/api/notifications/settings').send(settings)
    expect((await api(a.token).post('/api/buddies/requests').send({ toUserId: a.user.id })).status).toBe(400)
    const req = await api(a.token).post('/api/buddies/requests').send({ toUserId: b.user.id })
    expect(req.status).toBe(201)
    expect((await api(a.token).post('/api/buddies/requests').send({ toUserId: b.user.id })).status).toBe(409)
    await api(c.token).post('/api/buddies/requests').send({ toUserId: b.user.id })
    expect((await api(a.token).get('/api/buddies/current')).status).toBe(404)

    const inbox = await api(b.token).get('/api/buddies/requests')
    expect(inbox.body.incoming.map((r) => r.fromName)).toEqual(expect.arrayContaining(['Alice']))
    expect((await api(a.token).post(`/api/buddies/requests/${req.body.id}/accept`)).status).toBe(404)
    const bench = await exerciseId('Barbell Bench Press')
    const earlier = await logWorkout(b.token, [[bench, [[5, 65]]]], { shared: true })
    const accepted = await api(b.token).post(`/api/buddies/requests/${req.body.id}/accept`)
    expect(accepted.status).toBe(200)
    expect((await api(c.token).get('/api/buddies/requests')).body.outgoing).toEqual([])
    expect((await api(c.token).post('/api/buddies/requests').send({ toUserId: a.user.id })).status).toBe(409)

    const shared = await logWorkout(b.token, [[bench, [[5, 70]]]], { shared: true })
    const secret = await logWorkout(b.token, [[bench, [[5, 72.5]]]], { shared: false })
    const view = await api(a.token).get('/api/buddies/current')
    expect(view.status).toBe(200)
    expect(view.body.buddy).toMatchObject({ displayName: 'Bob', streak: expect.any(Number) })
    expect(view.body.myStreak).toEqual(expect.any(Number))
    const ids = view.body.sharedWorkouts.map((w) => w.id)
    expect(ids).toContain(shared.workout.id)
    expect(ids).not.toContain(secret.workout.id)
    expect(ids).not.toContain(earlier.workout.id)
    expect((await api(a.token).get(`/api/buddies/current/workouts/${earlier.workout.id}`)).status).toBe(404)
    expect((await api(a.token).get(`/api/buddies/current/workouts/${shared.workout.id}`)).body.exercises[0].sets).toEqual([{ reps: 5, weightKg: 70 }])
    expect((await api(a.token).get(`/api/buddies/current/workouts/${secret.workout.id}`)).status).toBe(404)

    const notes = await api(a.token).get('/api/notifications')
    expect(notes.body.items.map((n) => n.type)).toEqual(expect.arrayContaining(['buddy_workout', 'buddy_accepted']))
    expect((await api(b.token).get('/api/notifications')).body.items.map((n) => n.type)).toContain('buddy_request')

    expect((await api(a.token).delete('/api/buddies/current')).status).toBe(204)
    expect((await api(a.token).get(`/api/buddies/current/workouts/${shared.workout.id}`)).status).toBe(404)
    expect((await api(b.token).get('/api/buddies/current')).status).toBe(404)
    expect((await api(c.token).post('/api/buddies/requests').send({ toUserId: a.user.id })).status).toBe(201)
  })

  it('lets the receiver decline and the sender cancel', async () => {
    const g = gym()
    const a = await userWithProfile({ gym: g })
    const b = await userWithProfile({ gym: g })
    const r1 = await api(a.token).post('/api/buddies/requests').send({ toUserId: b.user.id })
    expect((await api(b.token).post(`/api/buddies/requests/${r1.body.id}/decline`)).status).toBe(204)
    expect((await api(b.token).post(`/api/buddies/requests/${r1.body.id}/accept`)).status).toBe(409)
    const r2 = await api(a.token).post('/api/buddies/requests').send({ toUserId: b.user.id })
    expect((await api(b.token).delete(`/api/buddies/requests/${r2.body.id}`)).status).toBe(404)
    expect((await api(a.token).delete(`/api/buddies/requests/${r2.body.id}`)).status).toBe(204)
    expect((await api(a.token).post('/api/buddies/requests').send({ toUserId: 999999 })).status).toBe(404)
  })

  it('removes the active pairing when a user deletes their account', async () => {
    const sender = await userWithProfile()
    const recipient = await userWithProfile()
    const request = await api(sender.token).post('/api/buddies/requests').send({ toUserId: recipient.user.id })
    expect(request.status).toBe(201)
    const accepted = await api(recipient.token).post(`/api/buddies/requests/${request.body.id}/accept`)
    expect(accepted.status).toBe(200)
    const deleted = await api(sender.token).delete('/api/me').send({ password: 'password123' })
    expect(deleted.status).toBe(204)
    expect((await api(recipient.token).get('/api/buddies/current')).status).toBe(404)
  })
})
