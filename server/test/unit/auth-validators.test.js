import { describe, it, expect } from 'vitest'
import { changePasswordSchema, loginSchema, profileSchema, registerSchema, updateMeSchema } from '../../src/validators/auth.js'

describe('auth validators', () => {
  it('normalises the email on register and login', () => {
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

  it('sorts and dedups training days in the profile', () => {
    const p = profileSchema.parse({ goal: 'stay_fit', experience: 'beginner', trainingDays: [5, 1, 3, 1], gym: 'Home' })
    expect(p.trainingDays).toEqual([1, 3, 5])
  })
})
