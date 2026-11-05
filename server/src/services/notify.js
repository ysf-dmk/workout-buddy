import { query } from '../db/pool.js'
import { isInQuietHours, localMinutes, minutesUntil } from '../lib/time.js'

const BEHAVIOUR_TYPES = new Set(['missed_session', 'streak_risk', 'buddy_workout'])

export async function getSettings (userId) {
  const { rows } = await query('SELECT * FROM notification_settings WHERE user_id = $1', [userId])
  return rows[0] || { enabled: true, max_per_day: 3, quiet_start: '22:00:00', quiet_end: '08:00:00' }
}

export async function notify (userId, type, payload = {}, { dedupeKey = null, now = new Date() } = {}) {
  const [settings, userRow] = await Promise.all([
    getSettings(userId),
    query('SELECT timezone FROM users WHERE id = $1 AND status = \'active\'', [userId])
  ])
  if (!userRow.rows[0]) return null
  const behaviour = BEHAVIOUR_TYPES.has(type)
  if (behaviour && !settings.enabled) return null
  if (behaviour) {
    const { rows } = await query(
      `SELECT count(*)::int AS n FROM notifications
       WHERE user_id = $1 AND type = ANY($2) AND created_at > $3::timestamptz - interval '24 hours'`,
      [userId, [...BEHAVIOUR_TYPES], now]
    )
    if (rows[0].n >= settings.max_per_day) return null
  }
  const minutes = localMinutes(now, userRow.rows[0].timezone)
  const delay = isInQuietHours(minutes, settings.quiet_start, settings.quiet_end) ? minutesUntil(minutes, settings.quiet_end) : 0
  const deliverAt = new Date(now.getTime() + delay * 60000)
  const { rows } = await query(
    `INSERT INTO notifications (user_id, type, payload, dedupe_key, deliver_at, created_at)
     VALUES ($1, $2, $3, $4, $5, $6) ON CONFLICT (user_id, dedupe_key) DO NOTHING RETURNING *`,
    [userId, type, payload, dedupeKey, deliverAt, now]
  )
  return rows[0] || null
}
