import { z } from 'zod'

const time = z.string().regex(/^([01]\d|2[0-3]):[0-5]\d$/, 'Use HH:MM')
export const settingsSchema = z.object({ enabled: z.boolean(), maxPerDay: z.number().int().min(1).max(10), quietStart: time, quietEnd: time })
export const settingsOut = (s) => ({ enabled: s.enabled, maxPerDay: s.max_per_day, quietStart: String(s.quiet_start).slice(0, 5), quietEnd: String(s.quiet_end).slice(0, 5) })
