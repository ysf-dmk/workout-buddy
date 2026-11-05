import { describe, it, expect } from 'vitest'
import { api, makeAdmin, register, userWithProfile } from './helpers.js'

describe('Administration', () => {
  it('is only reachable by administrators', async () => {
    const { token } = await register()
    expect((await api(token).get('/api/admin/users')).status).toBe(403)
    expect((await api().get('/api/admin/users')).status).toBe(401)
  })

  it('lists users, opens an account and shows stats', async () => {
    const admin = await makeAdmin()
    const target = await userWithProfile({}, { displayName: 'Findable Person' })
    const list = await api(admin.token).get('/api/admin/users?q=Findable')
    expect(list.body.map((u) => u.id)).toContain(target.user.id)
    const one = await api(admin.token).get(`/api/admin/users/${target.user.id}`)
    expect(one.body).toMatchObject({ user: { displayName: 'Findable Person' }, profile: { goal: 'build_muscle' }, stats: { workouts: 0, meals: 0 } })
    expect((await api(admin.token).get('/api/admin/users/999999')).status).toBe(404)
    const stats = await api(admin.token).get('/api/admin/stats')
    expect(stats.body.users).toBeGreaterThan(0)
    expect(stats.body.exercises).toBeGreaterThanOrEqual(40)
  })

  it('suspends a user who then cannot log in, and reactivates them', async () => {
    const admin = await makeAdmin()
    const target = await register()
    const s = await api(admin.token).post(`/api/admin/users/${target.user.id}/suspend`)
    expect(s.body.status).toBe('suspended')
    expect((await api().post('/api/auth/login').send({ email: target.email, password: 'password123' })).status).toBe(403)
    expect((await api(target.token).get('/api/me')).status).toBe(403)
    await api(admin.token).post(`/api/admin/users/${target.user.id}/reactivate`)
    expect((await api().post('/api/auth/login').send({ email: target.email, password: 'password123' })).status).toBe(200)
    expect((await api(admin.token).post(`/api/admin/users/${admin.user.id}/suspend`)).status).toBe(400)
    expect((await api(admin.token).post('/api/admin/users/999999/suspend')).status).toBe(404)
  })

  it('deletes an account and its data, but not its own', async () => {
    const admin = await makeAdmin()
    const target = await register()
    expect((await api(admin.token).delete(`/api/admin/users/${admin.user.id}`)).status).toBe(400)
    expect((await api(admin.token).delete(`/api/admin/users/${target.user.id}`)).status).toBe(204)
    expect((await api(admin.token).delete(`/api/admin/users/${target.user.id}`)).status).toBe(404)
    expect((await api().post('/api/auth/login').send({ email: target.email, password: 'password123' })).status).toBe(401)
  })
})
