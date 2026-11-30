import { describe, it, expect } from 'vitest'
import * as Coach from '../../src/models/coach.model.js'
import { exerciseId, logWorkout, register } from '../helpers.js'

describe('Coach model (SQL)', () => {
  it('stores an exchange, returns the latest messages oldest first, and clears them', async () => {
    const { user } = await register()
    await Coach.addExchange(user.id, 'one', 'reply one')
    await Coach.addExchange(user.id, 'two', 'reply two')
    const last3 = await Coach.recentMessages(user.id, 3)
    expect(last3.map((m) => m.content)).toEqual(['reply one', 'two', 'reply two'])
    expect(last3.map((m) => m.role)).toEqual(['assistant', 'user', 'assistant'])
    await Coach.clearMessages(user.id)
    expect(await Coach.recentMessages(user.id, 10)).toEqual([])
  })

  it('lists the sets of recent finished workouts only', async () => {
    const { token, user } = await register()
    expect(await Coach.recentSets(user.id, 21)).toEqual([])
    await logWorkout(token, [[await exerciseId('Barbell Bench Press'), [[8, 60], [6, 65]]]])
    const sets = await Coach.recentSets(user.id, 21)
    expect(sets.map((s) => [s.reps, s.weight_kg])).toEqual([[8, 60], [6, 65]])
    expect(sets[0].exercise).toBe('Barbell Bench Press')
  })
})
