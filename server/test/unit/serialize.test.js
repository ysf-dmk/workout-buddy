import { describe, it, expect } from 'vitest'
import { profileOut, publicUser } from '../../src/lib/serialize.js'
import { isObjectId } from '../../src/lib/http.js'

describe('serializers', () => {
  it('publicUser exposes a string id and no secrets', () => {
    const out = publicUser({ _id: { toString: () => 'abc' }, email: 'a@b.c', displayName: 'A', passwordHash: 'secret', role: 'user' })
    expect(typeof out.id).toBe('string')
    expect(JSON.stringify(out)).not.toContain('secret')
  })

  it('profileOut returns null without a profile and defaults the calorie target to null', () => {
    expect(profileOut(undefined)).toBeNull()
    expect(profileOut({ goal: 'stay_fit', experience: 'beginner', trainingDays: [1], gym: 'Home' }).calorieTarget).toBeNull()
  })

  it('isObjectId accepts 24 hex characters only', () => {
    expect(isObjectId('507f1f77bcf86cd799439011')).toBe(true)
    expect(isObjectId('123')).toBe(false)
    expect(isObjectId(42)).toBe(false)
  })
})
