import { describe, expect, it } from 'vitest'
import { settingsOut, settingsSchema } from '../../src/validators/notifications.js'

describe('notification settings', () => {
  it('accepts valid settings and rejects invalid time and limits', () => {
    const settings = { enabled: true, maxPerDay: 3, quietStart: '22:00', quietEnd: '08:00' }
    expect(settingsSchema.safeParse(settings).success).toBe(true)
    expect(settingsSchema.safeParse({ ...settings, quietStart: '24:00' }).success).toBe(false)
    expect(settingsSchema.safeParse({ ...settings, maxPerDay: 11 }).success).toBe(false)
  })
  it('formats database times as HH:MM', () => {
    expect(settingsOut({ enabled: true, max_per_day: 3, quiet_start: '22:00:00', quiet_end: '08:00:00' })).toEqual({ enabled: true, maxPerDay: 3, quietStart: '22:00', quietEnd: '08:00' })
  })
})
