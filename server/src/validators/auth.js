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
