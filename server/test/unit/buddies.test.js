import { describe, expect, it } from 'vitest'
import { compatibility } from '../../src/lib/matching.js'
import { buddyRequestSchema } from '../../src/validators/buddies.js'

describe('buddy compatibility', () => {
  it('scores goal, level, shared days and gym', () => {
    const me = { goal: 'get_stronger', experience: 'beginner', training_days: [1, 3], gym: 'Fitness Park ' }
    expect(compatibility(me, { ...me, gym: 'fitness park' })).toMatchObject({ score: 10, percent: 100 })
    expect(compatibility(me, { goal: 'lose_fat', experience: 'advanced', training_days: [0], gym: 'Other' })).toMatchObject({ score: 0, percent: 0 })
    expect(compatibility(me, { ...me, experience: 'intermediate', training_days: [3] }).matches).toEqual({ sameGoal: true, sameLevel: false, sharedDays: 1, sameGym: true })
  })
})

describe('Buddy request validation', () => {
  it('accepts positive integer user IDs and rejects missing, string, fractional, and nonpositive IDs', () => {
    expect(buddyRequestSchema.parse({ toUserId: 42 })).toEqual({ toUserId: 42 })
    for (const toUserId of [undefined, '42', 1.5, 0, -1]) {
      expect(buddyRequestSchema.safeParse({ toUserId }).success).toBe(false)
    }
  })
})
