import { z } from 'zod'

// Preserve Express query coercion used by the original search endpoint.
export const adminSearchSchema = z.object({ q: z.any().optional() })
export const searchPattern = (q) => q ? `%${String(q).trim()}%` : null
