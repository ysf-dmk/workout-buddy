import { describe, it, expect } from 'vitest'
import { api, backdate, exerciseId, logWorkout, register, userWithProfile } from '../helpers.js'
import { query } from '../../src/db/pool.js'
import { notify } from '../../src/services/notify.js'
import { runDailyChecks } from '../../src/services/jobs.js'

const ALL_DAYS = [0, 1, 2, 3, 4, 5, 6]

async function aged (profile = {}) {
  const u = await userWithProfile({ trainingDays: ALL_DAYS, ...profile })
  await query('UPDATE users SET created_at = now() - interval \'30 days\', timezone = \'UTC\' WHERE id = $1', [u.user.id])
  await api(u.token).put('/api/notifications/settings').send({ enabled: true, maxPerDay: 10, quietStart: '00:00', quietEnd: '00:00' })
  return u
}

const types = async (token) => {
  const me = await api(token).get('/api/me')
  const { rows } = await query('SELECT type FROM notifications WHERE user_id = $1', [me.body.user.id])
  return rows.map((r) => r.type)
}

describe('Notification settings', () => {
  it('returns defaults, saves new settings and validates them', async () => {
    const { token } = await register()
    expect((await api(token).get('/api/notifications/settings')).body).toEqual({ enabled: true, maxPerDay: 3, quietStart: '22:00', quietEnd: '08:00' })
    const saved = await api(token).put('/api/notifications/settings').send({ enabled: false, maxPerDay: 1, quietStart: '21:30', quietEnd: '07:00' })
    expect(saved.body).toEqual({ enabled: false, maxPerDay: 1, quietStart: '21:30', quietEnd: '07:00' })
    expect((await api(token).put('/api/notifications/settings').send({ enabled: true, maxPerDay: 50, quietStart: '25:00', quietEnd: '7' })).status).toBe(400)
  })
})

describe('Behaviour-triggered notifications', () => {
  it('notifies once when yesterday\'s planned session was missed', async () => {
    const u = await aged()
    const now = new Date()
    now.setUTCHours(10, 0, 0, 0)
    await runDailyChecks(now)
    await runDailyChecks(now)
    expect((await types(u.token)).filter((t) => t === 'missed_session')).toHaveLength(1)
  })

  it('does not notify about a missed session when the user trained', async () => {
    const u = await aged()
    const yesterday = new Date(Date.now() - 86400000)
    yesterday.setUTCHours(12, 0, 0, 0)
    const w = await logWorkout(u.token, [[await exerciseId('Plank'), [[30, 0]]]])
    await backdate(w.workout.id, yesterday.toISOString())
    const now = new Date()
    now.setUTCHours(10, 0, 0, 0)
    await runDailyChecks(now)
    expect(await types(u.token)).not.toContain('missed_session')
  })

  it('warns in the evening when the streak is at risk, but not if already trained today', async () => {
    const u = await aged()
    const trained = await aged()
    const plank = await exerciseId('Plank')
    for (const user of [u, trained]) {
      const y = new Date(Date.now() - 86400000)
      y.setUTCHours(12, 0, 0, 0)
      const w = await logWorkout(user.token, [[plank, [[30, 0]]]])
      await backdate(w.workout.id, y.toISOString())
    }
    const t = await logWorkout(trained.token, [[plank, [[30, 0]]]])
    const evening = new Date()
    evening.setUTCHours(18, 0, 0, 0)
    await backdate(t.workout.id, new Date(evening.getTime() - 3600000).toISOString())
    const morning = new Date(evening)
    morning.setUTCHours(9)
    await runDailyChecks(morning)
    expect(await types(u.token)).not.toContain('streak_risk')
    await runDailyChecks(evening)
    expect(await types(u.token)).toContain('streak_risk')
    expect(await types(trained.token)).not.toContain('streak_risk')
  })

  it('respects the off switch, the daily maximum and quiet hours', async () => {
    const off = await aged()
    await api(off.token).put('/api/notifications/settings').send({ enabled: false, maxPerDay: 3, quietStart: '23:00', quietEnd: '06:00' })
    expect(await notify(off.user.id, 'missed_session', {}, { dedupeKey: 'x1' })).toBeNull()

    const capped = await aged()
    await api(capped.token).put('/api/notifications/settings').send({ enabled: true, maxPerDay: 1, quietStart: '23:00', quietEnd: '06:00' })
    expect(await notify(capped.user.id, 'missed_session', {}, { dedupeKey: 'c1' })).not.toBeNull()
    expect(await notify(capped.user.id, 'streak_risk', {}, { dedupeKey: 'c2' })).toBeNull()

    const quiet = await aged()
    await api(quiet.token).put('/api/notifications/settings').send({ enabled: true, maxPerDay: 5, quietStart: '22:00', quietEnd: '07:00' })
    const night = new Date()
    night.setUTCHours(23, 0, 0, 0)
    const n = await notify(quiet.user.id, 'streak_risk', {}, { dedupeKey: 'q1', now: night })
    expect(new Date(n.deliver_at).getTime() - night.getTime()).toBe(8 * 3600000)
    const midday = new Date()
    midday.setUTCHours(12, 0, 0, 0)
    const m = await notify(quiet.user.id, 'missed_session', {}, { dedupeKey: 'q2', now: midday })
    expect(new Date(m.deliver_at).getTime()).toBe(midday.getTime())
  })

  it('marks notifications read and deletes them', async () => {
    const u = await aged()
    const n1 = await notify(u.user.id, 'buddy_request', { fromName: 'X' }, { dedupeKey: 'r1', now: new Date(Date.now() - 1000) })
    await notify(u.user.id, 'buddy_accepted', { buddyName: 'Y' }, { dedupeKey: 'r2', now: new Date(Date.now() - 1000) })
    const c = api(u.token)
    expect((await c.get('/api/notifications')).body.unread).toBe(2)
    expect((await c.post(`/api/notifications/${n1.id}/read`)).status).toBe(204)
    expect((await c.get('/api/notifications')).body.unread).toBe(1)
    expect((await c.post('/api/notifications/read-all')).status).toBe(204)
    expect((await c.get('/api/notifications')).body.unread).toBe(0)
    expect((await c.delete(`/api/notifications/${n1.id}`)).status).toBe(204)
    expect((await c.delete(`/api/notifications/${n1.id}`)).status).toBe(404)
    expect((await c.post('/api/notifications/999999/read')).status).toBe(404)
  })

  it('runs the daily checks through the protected job endpoint', async () => {
    expect((await api().post('/api/jobs/daily-checks')).status).toBe(401)
    expect((await api().post('/api/jobs/daily-checks').set('x-job-secret', 'wrong')).status).toBe(401)
    const ok = await api().post('/api/jobs/daily-checks').set('x-job-secret', 'job-secret')
    expect(ok.status).toBe(200)
    expect(ok.body.usersChecked).toBeGreaterThan(0)
  })
})
