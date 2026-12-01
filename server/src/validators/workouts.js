import { z } from 'zod'

export const workoutSchema = z.object({
  templateId: z.number().int().positive().optional(),
  name: z.string().trim().max(60).optional()
})

export const workoutUpdateSchema = z.object({
  name: z.string().trim().max(60).nullable().optional(),
  shared: z.boolean().optional()
})

export const workoutExerciseSchema = z.object({
  exerciseId: z.number().int().positive()
})

const setFields = {
  reps: z.number().int().min(0).max(1000),
  weightKg: z.number().min(0).max(1000)
}

export const setSchema = z.object({
  ...setFields,
  weightKg: setFields.weightKg.default(0)
})

export const setUpdateSchema = z.object(setFields).partial()

export const finishWorkoutSchema = z.object({
  shared: z.boolean().optional()
})

export function isValidDate (date) {
  return typeof date === 'string' &&
    /^\d{4}-\d{2}-\d{2}$/.test(date) &&
    !Number.isNaN(Date.parse(`${date}T00:00:00.000Z`)) &&
    new Date(`${date}T00:00:00.000Z`).toISOString().slice(0, 10) === date
}
