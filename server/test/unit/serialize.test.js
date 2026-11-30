import { describe, it, expect } from 'vitest'
import { profileOut, publicUser } from '../../src/lib/serialize.js'

describe('serializers', () => {
  it('publicUser renames columns and never exposes the password hash', () => {
    const out = publicUser({ id: 1, email: 'a@b.c', display_name: 'A', password_hash: 'secret', role: 'user', status: 'active', locale: 'en', units: 'metric', timezone: 'Europe/Paris' })
    expect(out).toEqual({ id: 1, email: 'a@b.c', displayName: 'A', role: 'user', status: 'active', locale: 'en', units: 'metric', timezone: 'Europe/Paris' })
  })

  it('publicUser includes createdAt only when known', () => {
    const date = new Date('2026-01-01T00:00:00Z')
    expect(publicUser({ id: 1, created_at: date }).createdAt).toBe(date)
  })

  it('profileOut maps a profile row, and returns nothing when there is none', () => {
    const row = { goal: 'stay_fit', experience: 'beginner', training_days: [1], gym: 'Home', buddy_opt_in: true, calorie_target: 2200, updated_at: 'now' }
    expect(profileOut(row)).toEqual({ goal: 'stay_fit', experience: 'beginner', trainingDays: [1], gym: 'Home', buddyOptIn: true, calorieTarget: 2200, updatedAt: 'now' })
    expect(profileOut(undefined)).toBeUndefined()
  })
})
