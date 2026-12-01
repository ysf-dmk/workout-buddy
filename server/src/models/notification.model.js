import { query } from '../db/pool.js'

export async function getSettings (userId) {
  const { rows } = await query('SELECT * FROM notification_settings WHERE user_id = $1', [userId])
  return rows[0] || { enabled: true, max_per_day: 3, quiet_start: '22:00:00', quiet_end: '08:00:00' }
}
export async function saveSettings (id, s) {
  const { rows } = await query(`INSERT INTO notification_settings (user_id, enabled, max_per_day, quiet_start, quiet_end) VALUES ($1, $2, $3, $4, $5)
    ON CONFLICT (user_id) DO UPDATE SET enabled = $2, max_per_day = $3, quiet_start = $4, quiet_end = $5 RETURNING *`,
  [id, s.enabled, s.maxPerDay, s.quietStart, s.quietEnd])
  return rows[0]
}
export async function listNotifications (id) {
  const { rows } = await query('SELECT * FROM notifications WHERE user_id = $1 AND deliver_at <= now() ORDER BY deliver_at DESC LIMIT 50', [id])
  return rows
}
export async function markAllRead (id) {
  await query('UPDATE notifications SET read_at = now() WHERE user_id = $1 AND read_at IS NULL AND deliver_at <= now()', [id])
}
export async function markRead (id, userId) {
  const { rowCount } = await query('UPDATE notifications SET read_at = COALESCE(read_at, now()) WHERE id = $1 AND user_id = $2', [id, userId])
  return rowCount
}
export async function deleteNotification (id, userId) {
  const { rowCount } = await query('DELETE FROM notifications WHERE id = $1 AND user_id = $2', [id, userId])
  return rowCount
}
export async function activeTimezone (id) {
  const { rows } = await query("SELECT timezone FROM users WHERE id = $1 AND status = 'active'", [id])
  return rows[0]
}
export async function behaviourCount (id, types, now) {
  const { rows } = await query(`SELECT count(*)::int AS n FROM notifications
    WHERE user_id = $1 AND type = ANY($2) AND created_at > $3::timestamptz - interval '24 hours'`, [id, types, now])
  return rows[0].n
}
export async function insertNotification (id, type, payload, dedupeKey, deliverAt, now) {
  const { rows } = await query(`INSERT INTO notifications (user_id, type, payload, dedupe_key, deliver_at, created_at)
    VALUES ($1, $2, $3, $4, $5, $6) ON CONFLICT (user_id, dedupe_key) DO NOTHING RETURNING *`,
  [id, type, payload, dedupeKey, deliverAt, now])
  return rows[0] || null
}
export async function dailyUsers () {
  const { rows } = await query("SELECT u.id, u.timezone, u.created_at, p.training_days FROM users u JOIN profiles p ON p.user_id = u.id WHERE u.status = 'active'")
  return rows
}
