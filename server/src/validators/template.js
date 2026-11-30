import { z } from 'zod'

const itemSchema = z.object({
  exerciseId: z.number().int().positive(),
  targetSets: z.number().int().min(1).max(20).default(3)
})

const name = z.string().trim().min(1).max(60)

export const templateSchema = z.object({
  name,
  exercises: z.array(itemSchema).min(1, 'Add at least one exercise').max(30)
})

export const templateUpdateSchema = templateSchema.partial()
export const fromWorkoutSchema = z.object({ name })
