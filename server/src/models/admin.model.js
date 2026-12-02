import { query, transaction } from '../db/pool.js'
import { notFound } from '../lib/http.js'

export async function getStats () {
  const { rows } = await query(`SELECT
    (SELECT count(*)::int FROM users) AS users,
    (SELECT count(*)::int FROM users WHERE status = 'suspended') AS suspended,
    (SELECT count(*)::int FROM workouts WHERE finished_at IS NOT NULL) AS workouts,
    (SELECT count(*)::int FROM workouts WHERE finished_at > now() - interval '7 days') AS workouts_week,
    (SELECT count(*)::int FROM exercises WHERE NOT archived) AS exercises,
    (SELECT count(*)::int FROM buddy_pairs WHERE ended_at IS NULL) AS active_pairs`)
  return rows[0]
}

export async function listUsers (q) {
  const { rows } = await query(`SELECT u.*, (SELECT count(*)::int FROM workouts w WHERE w.user_id = u.id AND w.finished_at IS NOT NULL) AS workout_count
     FROM users u WHERE ($1::text IS NULL OR u.email ILIKE $1 OR u.display_name ILIKE $1)
     ORDER BY u.created_at DESC LIMIT 200`, [q])
  return rows
}

export async function getUserDetails (id) {
  const { rows } = await query('SELECT * FROM users WHERE id = $1', [id])
  if (!rows[0]) throw notFound('User')
  const profile = await query('SELECT * FROM profiles WHERE user_id = $1', [id])
  const stats = await query(`SELECT count(*) FILTER (WHERE finished_at IS NOT NULL)::int AS workouts, max(finished_at) AS last_workout,
       (SELECT count(*)::int FROM meals WHERE user_id = $1) AS meals
     FROM workouts WHERE user_id = $1`, [id])
  return { user: rows[0], profile: profile.rows[0], stats: stats.rows[0] }
}

export async function setUserStatus (id, status) {
  return transaction(async (client) => {
    const { rows } = await client.query('UPDATE users SET status = $2 WHERE id = $1 RETURNING *', [id, status])
    if (!rows[0]) throw notFound('User')
    if (status === 'suspended') {
      await client.query(`UPDATE buddy_requests SET status = 'cancelled', answered_at = now()
        WHERE status = 'pending' AND (from_user_id = $1 OR to_user_id = $1)`, [id])
      await client.query(`UPDATE buddy_pairs SET ended_at = now()
        WHERE ended_at IS NULL AND (user_a_id = $1 OR user_b_id = $1)`, [id])
    }
    return rows[0]
  })
}

export async function deleteUser (id) {
  const { rowCount } = await query('DELETE FROM users WHERE id = $1', [id])
  return rowCount
}
