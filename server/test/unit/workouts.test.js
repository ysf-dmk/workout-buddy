import { describe, it, expect } from 'vitest'
import {
  workoutSchema,
  workoutUpdateSchema,
  workoutExerciseSchema,
  setSchema,
  setUpdateSchema,
  finishWorkoutSchema,
  isValidDate
} from '../../src/validators/workouts.js'

describe('Workout validators', () => {
  it('accepts a valid workout', () => {
    expect(workoutSchema.safeParse({
      name: 'Push day'
    }).success).toBe(true)
  })

  it('rejects an invalid template ID', () => {
    expect(workoutSchema.safeParse({
      templateId: -1
    }).success).toBe(false)
  })

  it('accepts workout updates', () => {
    expect(workoutUpdateSchema.safeParse({
      name: 'Chest',
      shared: false
    }).success).toBe(true)
  })

  it('validates exercise IDs', () => {
    expect(workoutExerciseSchema.safeParse({
      exerciseId: 1
    }).success).toBe(true)

    expect(workoutExerciseSchema.safeParse({
      exerciseId: 0
    }).success).toBe(false)
  })

  it('accepts valid sets', () => {
    expect(setSchema.safeParse({
      reps: 10,
      weightKg: 60
    }).success).toBe(true)
  })

  it('rejects negative repetitions', () => {
    expect(setSchema.safeParse({
      reps: -1
    }).success).toBe(false)
  })

  it('defaults weight to zero', () => {
    expect(setSchema.parse({
      reps: 10
    }).weightKg).toBe(0)
  })

  it('accepts partial set updates', () => {
    expect(setUpdateSchema.safeParse({
      reps: 8
    }).success).toBe(true)
  })

  it('validates workout sharing', () => {
    expect(finishWorkoutSchema.safeParse({
      shared: true
    }).success).toBe(true)

    expect(finishWorkoutSchema.safeParse({
      shared: 'yes'
    }).success).toBe(false)
  })

  it('validates calendar dates', () => {
    expect(isValidDate('2026-01-15')).toBe(true)
    expect(isValidDate('2026-02-30')).toBe(false)
    expect(isValidDate('invalid')).toBe(false)
  })
})
