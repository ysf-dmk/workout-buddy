import { z } from 'zod'

export const coachMessageSchema = z.object({ content: z.string().trim().min(1).max(1000) })
