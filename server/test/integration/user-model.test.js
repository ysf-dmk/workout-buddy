import { describe, it, expect, beforeEach } from 'vitest'
import User from '../../src/models/user.model.js'
import { clearTestDb } from '../mongo-helpers.js'

const base = { email: 'a@test.dev', passwordHash: 'x', displayName: 'A' }

describe('User model', () => {
  beforeEach(clearTestDb)

  it('applies defaults and hides the password hash by default', async () => {
    await User.create(base)
    const u = await User.findOne({ email: base.email })
    expect(u).toMatchObject({ role: 'user', status: 'active', timezone: 'Europe/Paris', units: 'metric' })
    expect(u.passwordHash).toBeUndefined()
    expect(u.profile).toBeUndefined()
    expect(u.notificationSettings).toMatchObject({ enabled: true, maxPerDay: 3, quietStart: '22:00', quietEnd: '08:00' })
  })

  it('lowercases the email and enforces uniqueness', async () => {
    await User.syncIndexes()
    await User.create({ ...base, email: 'Joe@Test.dev' })
    expect((await User.findOne()).email).toBe('joe@test.dev')
    await expect(User.create({ ...base, email: 'JOE@test.dev' })).rejects.toMatchObject({ code: 11000 })
  })

  it('rejects an invalid profile goal', async () => {
    const profile = { goal: 'fly', experience: 'beginner', trainingDays: [1], gym: 'Home' }
    await expect(User.create({ ...base, profile })).rejects.toThrow()
  })
})
