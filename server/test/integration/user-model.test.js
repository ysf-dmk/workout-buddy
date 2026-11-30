import { describe, it, expect } from 'vitest'
import { query } from '../../src/db/pool.js'
import * as Profile from '../../src/models/profile.model.js'
import * as User from '../../src/models/user.model.js'
import { unique } from '../helpers.js'

const newUser = (email = `${unique()}@test.dev`) => ({ email, passwordHash: 'x', displayName: 'A', role: 'user', locale: 'en', timezone: 'Europe/Paris' })

describe('User model (SQL)', () => {
  it('creates a user, and returns null for a duplicate email', async () => {
    const data = newUser()
    const user = await User.createUser(data)
    expect(user).toMatchObject({ email: data.email, display_name: 'A', status: 'active' })
    expect(await User.createUser(data)).toBeNull()
  })

  it('finds by email and by id, without exposing the hash in the session user', async () => {
    const data = newUser()
    const user = await User.createUser(data)
    expect((await User.findByEmail(data.email)).id).toBe(user.id)
    expect(await User.findByEmail('nobody@test.dev')).toBeNull()
    const session = await User.findSessionUser(user.id)
    expect(session.email).toBe(data.email)
    expect(session).not.toHaveProperty('password_hash')
    expect(await User.findSessionUser(999999999)).toBeNull()
  })

  it('updates only the given fields', async () => {
    const user = await User.createUser(newUser())
    const updated = await User.updateUser(user.id, { displayName: 'B' })
    expect(updated).toMatchObject({ display_name: 'B', locale: 'en', units: 'metric', timezone: 'Europe/Paris' })
  })

  it('changes the password hash', async () => {
    const user = await User.createUser(newUser())
    await User.setPasswordHash(user.id, 'new-hash')
    expect(await User.findPasswordHash(user.id)).toBe('new-hash')
  })

  it('deletes the user and cascades to the profile', async () => {
    const user = await User.createUser(newUser())
    await Profile.upsertProfile(user.id, { goal: 'stay_fit', experience: 'beginner', trainingDays: [1], gym: 'Home', buddyOptIn: false })
    expect(await User.deleteUser(user.id)).toBe(true)
    expect(await User.deleteUser(user.id)).toBe(false)
    const { rows } = await query('SELECT count(*)::int AS n FROM profiles WHERE user_id = $1', [user.id])
    expect(rows[0].n).toBe(0)
  })
})

describe('Profile model (SQL)', () => {
  it('reports created on the first save and not on the second', async () => {
    const user = await User.createUser(newUser())
    const p = { goal: 'stay_fit', experience: 'beginner', trainingDays: [1, 3], gym: 'Home', buddyOptIn: false }
    expect(await Profile.findByUserId(user.id)).toBeNull()
    expect((await Profile.upsertProfile(user.id, p)).created).toBe(true)
    const second = await Profile.upsertProfile(user.id, { ...p, gym: 'Basic-Fit' })
    expect(second.created).toBe(false)
    expect(second.profile).toMatchObject({ gym: 'Basic-Fit', training_days: [1, 3], calorie_target: null })
  })
})
