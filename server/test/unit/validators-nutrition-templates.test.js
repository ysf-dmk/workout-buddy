import { describe, it, expect } from 'vitest'
import { coachMessageSchema } from '../../src/validators/coach.js'
import { foodSearchSchema, mealSchema, mealUpdateSchema } from '../../src/validators/meal.js'
import { fromWorkoutSchema, templateSchema, templateUpdateSchema } from '../../src/validators/template.js'

describe('template validators', () => {
  it('needs a name and at least one exercise, and defaults target sets to 3', () => {
    expect(templateSchema.safeParse({ name: 'A', exercises: [] }).success).toBe(false)
    expect(templateSchema.safeParse({ name: ' ', exercises: [{ exerciseId: 1 }] }).success).toBe(false)
    expect(templateSchema.parse({ name: ' Legs ', exercises: [{ exerciseId: 1 }] })).toEqual({ name: 'Legs', exercises: [{ exerciseId: 1, targetSets: 3 }] })
    expect(templateSchema.safeParse({ name: 'A', exercises: [{ exerciseId: 1, targetSets: 21 }] }).success).toBe(false)
  })

  it('lets an update change only the name', () => {
    expect(templateUpdateSchema.parse({ name: 'New' })).toEqual({ name: 'New' })
    expect(fromWorkoutSchema.safeParse({}).success).toBe(false)
  })
})

describe('meal validators', () => {
  it('defaults the macros to 0 and refuses negative or missing values', () => {
    expect(mealSchema.parse({ foodName: 'Rice', quantityG: 150, calories: 200 })).toMatchObject({ proteinG: 0, carbsG: 0, fatG: 0 })
    expect(mealSchema.safeParse({ foodName: 'Rice', quantityG: 150, calories: -1 }).success).toBe(false)
    expect(mealSchema.safeParse({ quantityG: 150, calories: 1 }).success).toBe(false)
    expect(mealSchema.safeParse({ foodName: 'Rice', quantityG: 1, calories: 1, eatenAt: 'yesterday' }).success).toBe(false)
  })

  it('accepts a partial update but not an invalid field', () => {
    expect(mealUpdateSchema.parse({ calories: 300 })).toEqual({ calories: 300 })
    expect(mealUpdateSchema.safeParse({ calories: 1.5 }).success).toBe(false)
  })

  it('needs 2 characters to search food', () => {
    expect(foodSearchSchema.safeParse({ q: 'a' }).success).toBe(false)
    expect(foodSearchSchema.parse({ q: ' egg ' })).toEqual({ q: 'egg' })
  })
})

describe('coach validator', () => {
  it('trims the message and limits it to 1000 characters', () => {
    expect(coachMessageSchema.parse({ content: ' hi ' })).toEqual({ content: 'hi' })
    expect(coachMessageSchema.safeParse({ content: '   ' }).success).toBe(false)
    expect(coachMessageSchema.safeParse({ content: 'x'.repeat(1001) }).success).toBe(false)
  })
})
