import { z } from 'zod'

export const MUSCLE_GROUPS = ['chest', 'back', 'shoulders', 'biceps', 'triceps', 'legs', 'glutes', 'core', 'full_body', 'cardio']
export const EQUIPMENT = ['barbell', 'dumbbell', 'machine', 'cable', 'bodyweight', 'kettlebell', 'band', 'other']

const youtube = z.string().trim().url().refine((u) => /^https:\/\/(www\.)?(youtube\.com|youtu\.be)\//.test(u), 'Must be a YouTube link')

export const exerciseSchema = z.object({
  name: z.string().trim().min(2).max(80),
  nameFr: z.string().trim().max(80).nullable().optional(),
  description: z.string().trim().min(10).max(2000),
  descriptionFr: z.string().trim().max(2000).nullable().optional(),
  muscleGroup: z.enum(MUSCLE_GROUPS),
  equipment: z.enum(EQUIPMENT),
  videoUrl: youtube.nullable().optional()
})

export const exerciseUpdateSchema = exerciseSchema.partial()
