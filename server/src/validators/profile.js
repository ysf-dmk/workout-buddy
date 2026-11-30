import { z } from 'zod'

export const profileSchema = z.object({
  goal: z.enum(['build_muscle', 'lose_fat', 'get_stronger', 'stay_fit']),
  experience: z.enum(['beginner', 'intermediate', 'advanced']),
  trainingDays: z.array(z.number().int().min(0).max(6)).min(1, 'Pick at least one training day').max(7)
    .transform((days) => [...new Set(days)].sort()),
  gym: z.string().trim().min(1, 'Gym is required').max(80),
  buddyOptIn: z.boolean().optional().default(false),
  calorieTarget: z.number().int().min(800).max(6000).nullable().optional()
})
