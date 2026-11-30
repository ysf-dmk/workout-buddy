import { z } from 'zod'
import { validTimezone } from '../lib/accounts.js'

export const registerSchema = z.object({
  email: z.string().trim().toLowerCase().pipe(z.email()),
  password: z.string().min(8, 'Password must be at least 8 characters').max(128),
  displayName: z.string().trim().min(1).max(40),
  locale: z.enum(['en', 'fr']).optional(),
  timezone: z.string().max(60).optional()
})

export const loginSchema = z.object({
  email: z.string().trim().toLowerCase(),
  password: z.string().min(1)
})

export const updateMeSchema = z.object({
  displayName: z.string().trim().min(1).max(40).optional(),
  locale: z.enum(['en', 'fr']).optional(),
  units: z.enum(['metric', 'imperial']).optional(),
  timezone: z.string().max(60).refine(validTimezone, 'Unknown time zone').optional()
})

export const changePasswordSchema = z.object({
  currentPassword: z.string(),
  newPassword: registerSchema.shape.password
})

export const deleteAccountSchema = z.object({ password: z.string() })

export const profileSchema = z.object({
  goal: z.enum(['build_muscle', 'lose_fat', 'get_stronger', 'stay_fit']),
  experience: z.enum(['beginner', 'intermediate', 'advanced']),
  trainingDays: z.array(z.number().int().min(0).max(6)).min(1, 'Pick at least one training day').max(7)
    .transform((days) => [...new Set(days)].sort()),
  gym: z.string().trim().min(1, 'Gym is required').max(80),
  buddyOptIn: z.boolean().optional().default(false),
  calorieTarget: z.number().int().min(800).max(6000).nullable().optional()
})
