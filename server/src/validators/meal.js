import { z } from 'zod'

const mealFields = {
  foodName: z.string().trim().min(1).max(120),
  quantityG: z.number().positive().max(5000),
  calories: z.number().int().min(0).max(10000),
  proteinG: z.number().min(0).max(1000),
  carbsG: z.number().min(0).max(1000),
  fatG: z.number().min(0).max(1000),
  eatenAt: z.iso.datetime({ offset: true })
}

export const mealSchema = z.object({
  ...mealFields,
  proteinG: mealFields.proteinG.default(0),
  carbsG: mealFields.carbsG.default(0),
  fatG: mealFields.fatG.default(0),
  eatenAt: mealFields.eatenAt.optional()
})

export const mealUpdateSchema = z.object(mealFields).partial()

export const foodSearchSchema = z.object({ q: z.string().trim().min(2, 'Type at least 2 characters') })
