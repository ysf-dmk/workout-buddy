import { z } from 'zod'

export const buddyRequestSchema = z.object({ toUserId: z.number().int().positive() })
