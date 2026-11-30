import { describe, it, expect } from 'vitest'
import { api, register, unique } from './helpers.js'
import User from '../src/models/user.model.js'

describe('Auth and account', () => {
  it('registers a user, returns a token and never exposes the password', async () => {
    const email = `${unique()}@Test.dev`
    const res = await api().post('/api/auth/register').send({ email, password: 'password123', displayName: 'Joe' })
    expect(res.status).toBe(201)
    expect(res.body.token).toBeTruthy()
    expect(res.body.user.email).toBe(email.toLowerCase())
    expect(res.body.user).not.toHaveProperty('password_hash')
    expect(res.body.user).not.toHaveProperty('passwordHash')
    const stored = await User.findOne({ email: email.toLowerCase() }).select('+passwordHash').lean()
    expect(stored.passwordHash).not.toBe('password123')
    expect(stored.passwordHash.startsWith('$2')).toBe(true)
  })

  it('rejects a duplicate email with 409 and creates no account', async () => {
    const { email } = await register()
    const res = await api().post('/api/auth/register').send({ email, password: 'password123', displayName: 'Again' })
    expect(res.status).toBe(409)
    expect(await User.countDocuments({ email })).toBe(1)
  })

  it('validates registration fields', async () => {
    const res = await api().post('/api/auth/register').send({ email: 'not-an-email', password: 'short', displayName: '' })
    expect(res.status).toBe(400)
    expect(res.body.details.map((d) => d.field)).toEqual(expect.arrayContaining(['email', 'password', 'displayName']))
  })

  it('logs in with correct credentials and rejects wrong ones', async () => {
    const { email } = await register()
    const ok = await api().post('/api/auth/login').send({ email, password: 'password123' })
    expect(ok.status).toBe(200)
    expect(ok.body.token).toBeTruthy()
    const bad = await api().post('/api/auth/login').send({ email, password: 'wrongpass' })
    expect(bad.status).toBe(401)
    const unknown = await api().post('/api/auth/login').send({ email: 'nobody@test.dev', password: 'x' })
    expect(unknown.status).toBe(401)
  })

  it('logout returns 204', async () => {
    expect((await api().post('/api/auth/logout')).status).toBe(204)
  })

  it('protects routes and rejects bad tokens', async () => {
    expect((await api().get('/api/me')).status).toBe(401)
    expect((await api('garbage').get('/api/me')).status).toBe(401)
    expect((await api().post('/api/auth/login').send({ email: 'x@test.dev' })).status).toBe(400)
  })

  it('returns and updates the current user', async () => {
    const { token } = await register()
    const me = await api(token).get('/api/me')
    expect(me.status).toBe(200)
    expect(me.body.profile).toBeNull()
    const upd = await api(token).patch('/api/me').send({ displayName: 'Youssef', locale: 'fr', units: 'imperial', timezone: 'Africa/Tunis' })
    expect(upd.status).toBe(200)
    expect(upd.body.user).toMatchObject({ displayName: 'Youssef', locale: 'fr', units: 'imperial', timezone: 'Africa/Tunis' })
    expect((await api(token).patch('/api/me').send({ timezone: 'Mars/Base' })).status).toBe(400)
  })

  it('changes the password only with the current one', async () => {
    const { token, email } = await register()
    expect((await api(token).put('/api/me/password').send({ currentPassword: 'nope', newPassword: 'newpassword1' })).status).toBe(400)
    expect((await api(token).put('/api/me/password').send({ currentPassword: 'password123', newPassword: 'newpassword1' })).status).toBe(204)
    expect((await api().post('/api/auth/login').send({ email, password: 'newpassword1' })).status).toBe(200)
  })

  it('deletes the account and all its data (GDPR)', async () => {
    const { token, user, email } = await register()
    await api(token).put('/api/profile').send({ goal: 'stay_fit', experience: 'beginner', trainingDays: [1], gym: 'Home' })
    expect((await api(token).delete('/api/me').send({ password: 'wrong' })).status).toBe(400)
    expect((await api(token).delete('/api/me').send({ password: 'password123' })).status).toBe(204)
    expect(await User.countDocuments({ _id: user.id })).toBe(0)
    expect((await api().post('/api/auth/login').send({ email, password: 'password123' })).status).toBe(401)
    expect((await api(token).get('/api/me')).status).toBe(401)
  })

  it('makes ADMIN_EMAIL an administrator at registration', async () => {
    const email = `${unique('admin')}@test.dev`
    process.env.ADMIN_EMAIL = email
    const res = await api().post('/api/auth/register').send({ email, password: 'password123', displayName: 'Boss' })
    delete process.env.ADMIN_EMAIL
    expect(res.body.user.role).toBe('admin')
  })

  it('returns 404 JSON for unknown API routes and 400 for malformed JSON', async () => {
    expect((await api().get('/api/nope')).status).toBe(404)
    const res = await api().post('/api/auth/login').set('content-type', 'application/json').send('{bad')
    expect(res.status).toBe(400)
    expect((await api().get('/api/health')).body).toEqual({ ok: true })
  })
})
