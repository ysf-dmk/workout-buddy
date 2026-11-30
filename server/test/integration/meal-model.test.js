import { describe, it, expect } from 'vitest'
import * as Meal from '../../src/models/meal.model.js'
import { register } from '../helpers.js'

const rice = { foodName: 'Rice', quantityG: 150, calories: 200, proteinG: 4, carbsG: 44, fatG: 0.5 }

describe('Meal model (SQL)', () => {
  it('creates, finds, updates and deletes a meal', async () => {
    const { user } = await register()
    const meal = await Meal.createMeal(user.id, rice)
    expect(meal).toMatchObject({ food_name: 'Rice', calories: 200 })
    expect((await Meal.findForUser(user.id, meal.id)).id).toBe(meal.id)
    const updated = await Meal.updateMeal(user.id, meal.id, { calories: 250 })
    expect(updated).toMatchObject({ calories: 250, food_name: 'Rice' })
    expect(await Meal.deleteMeal(user.id, meal.id)).toBe(true)
    expect(await Meal.deleteMeal(user.id, meal.id)).toBe(false)
    expect(await Meal.findForUser(user.id, meal.id)).toBeNull()
  })

  it('keeps meals private to their owner', async () => {
    const [a, b] = [await register(), await register()]
    const meal = await Meal.createMeal(a.user.id, rice)
    expect(await Meal.findForUser(b.user.id, meal.id)).toBeNull()
    expect(await Meal.updateMeal(b.user.id, meal.id, { calories: 1 })).toBeNull()
    expect(await Meal.deleteMeal(b.user.id, meal.id)).toBe(false)
  })

  it('groups meals by the local day of the user\'s time zone', async () => {
    const { user } = await register()
    // 23:30 in Paris on 5 Nov is 22:30 UTC; 00:30 in Paris on 6 Nov is 23:30 UTC.
    await Meal.createMeal(user.id, { ...rice, calories: 100, eatenAt: '2026-11-05T22:30:00Z' })
    await Meal.createMeal(user.id, { ...rice, calories: 300, eatenAt: '2026-11-05T23:30:00Z' })
    expect((await Meal.listOnDay(user.id, 'Europe/Paris', '2026-11-05')).map((m) => m.calories)).toEqual([100])
    expect((await Meal.listOnDay(user.id, 'Europe/Paris', '2026-11-06')).map((m) => m.calories)).toEqual([300])
    expect((await Meal.listOnDay(user.id, 'UTC', '2026-11-05')).map((m) => m.calories)).toEqual([100, 300])
    const days = await Meal.caloriesByDay(user.id, 'Europe/Paris', '2026-11-05', '2026-11-06')
    expect(Object.fromEntries(days.map((d) => [d.day, d.calories]))).toEqual({ '2026-11-05': 100, '2026-11-06': 300 })
    expect((await Meal.dayTotals(user.id, 'Europe/Paris', '2026-11-06')).calories).toBe(300)
  })
})
