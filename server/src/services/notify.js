import { activeTimezone, behaviourCount, getSettings, insertNotification } from '../models/notification.model.js'
import { isInQuietHours, localMinutes, minutesUntil } from '../lib/time.js'

export { getSettings } from '../models/notification.model.js'
const BEHAVIOUR_TYPES = new Set(['missed_session', 'streak_risk', 'buddy_workout'])

export async function notify (userId, type, payload = {}, { dedupeKey = null, now = new Date() } = {}) {
  const [settings, user] = await Promise.all([getSettings(userId), activeTimezone(userId)])
  if (!user) return null
  const behaviour = BEHAVIOUR_TYPES.has(type)
  if (behaviour && !settings.enabled) return null
  if (behaviour && await behaviourCount(userId, [...BEHAVIOUR_TYPES], now) >= settings.max_per_day) return null
  const minutes = localMinutes(now, user.timezone)
  const delay = isInQuietHours(minutes, settings.quiet_start, settings.quiet_end) ? minutesUntil(minutes, settings.quiet_end) : 0
  const deliverAt = new Date(now.getTime() + delay * 60000)
  return insertNotification(userId, type, payload, dedupeKey, deliverAt, now)
}
