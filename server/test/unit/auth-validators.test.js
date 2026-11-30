import { describe, it, expect } from 'vitest'
import { changePasswordSchema, loginSchema, registerSchema, updateMeSchema } from '../../src/validators/auth.js'
import { profileSchema } from '../../src/validators/profile.js'

const PROFILE = { goal: 'stay_fit', experience: 'beginner', trainingDays: [5, 1, 3, 1], gym: 'Home' }

describe('auth validators', () => {
  it('normalises the email and trims the name on register and login', () => {
    const r = registerSchema.parse({ email: ' Joe@Test.DEV ', password: 'password123', displayName: ' Joe ' })
    expect(r).toMatchObject({ email: 'joe@test.dev', displayName: 'Joe' })
    expect(loginSchema.parse({ email: ' A@B.c ', password: 'x' }).email).toBe('a@b.c')
  })

  it('rejects short passwords and bad emails', () => {
    expect(registerSchema.safeParse({ email: 'nope', password: 'short', displayName: 'J' }).success).toBe(false)
    expect(changePasswordSchema.safeParse({ currentPassword: 'a', newPassword: 'short' }).success).toBe(false)
  })

  it('rejects an unknown time zone in updateMe', () => {
    expect(updateMeSchema.safeParse({ timezone: 'Mars/Base' }).success).toBe(false)
    expect(updateMeSchema.safeParse({ timezone: 'Africa/Tunis' }).success).toBe(true)
  })
})

describe('profile validator', () => {
  it('sorts and dedups training days and defaults buddyOptIn to false', () => {
    const p = profileSchema.parse(PROFILE)
    expect(p.trainingDays).toEqual([1, 3, 5])
    expect(p.buddyOptIn).toBe(false)
  })

  it('rejects an unknown goal, no days and an out-of-range calorie target', () => {
    expect(profileSchema.safeParse({ ...PROFILE, goal: 'fly' }).success).toBe(false)
    expect(profileSchema.safeParse({ ...PROFILE, trainingDays: [] }).success).toBe(false)
    expect(profileSchema.safeParse({ ...PROFILE, calorieTarget: 100 }).success).toBe(false)
  })
})
