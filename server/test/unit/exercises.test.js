import { describe, expect, it } from 'vitest'
import { exerciseSchema, exerciseUpdateSchema } from '../../src/validators/exercises.js'

const exercise = {
  name: ' Back Squat ',
  description: ' Bend your knees and hips. ',
  muscleGroup: 'legs',
  equipment: 'barbell'
}

describe('Exercise validation', () => {
  it('trims required text and accepts optional nullable fields', () => {
    expect(exerciseSchema.parse({ ...exercise, nameFr: null, videoUrl: null })).toEqual({
      ...exercise,
      name: 'Back Squat',
      description: 'Bend your knees and hips.',
      nameFr: null,
      videoUrl: null
    })
  })

  it('validates categories and only accepts HTTPS YouTube links', () => {
    expect(exerciseSchema.safeParse({ ...exercise, muscleGroup: 'unknown' }).success).toBe(false)
    expect(exerciseSchema.safeParse({ ...exercise, equipment: 'unknown' }).success).toBe(false)
    expect(exerciseSchema.safeParse({ ...exercise, videoUrl: 'https://youtube.com.example/watch' }).success).toBe(false)
    expect(exerciseSchema.safeParse({ ...exercise, videoUrl: 'https://youtu.be/abc' }).success).toBe(true)
  })

  it('allows empty and partial updates while validating provided fields', () => {
    expect(exerciseUpdateSchema.parse({})).toEqual({})
    expect(exerciseUpdateSchema.parse({ descriptionFr: null })).toEqual({ descriptionFr: null })
    expect(exerciseUpdateSchema.safeParse({ name: ' ' }).success).toBe(false)
    expect(exerciseSchema.safeParse({}).success).toBe(false)
  })
})
