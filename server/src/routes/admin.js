import { Router } from 'express'
import { query, transaction } from '../db/pool.js'
import { HttpError, idParam, notFound } from '../lib/http.js'
import { profileOut, publicUser } from '../lib/serialize.js'
import { requireAdmin, requireAuth } from '../middleware/auth.js'

const router = Router()
router.use('/api/admin', requireAuth, requireAdmin)

router.get('/api/admin/stats', async (_req, res) => {
  const { rows } = await query(`SELECT
    (SELECT count(*)::int FROM users) AS users,
    (SELECT count(*)::int FROM users WHERE status = 'suspended') AS suspended,
    (SELECT count(*)::int FROM workouts WHERE finished_at IS NOT NULL) AS workouts,
    (SELECT count(*)::int FROM workouts WHERE finished_at > now() - interval '7 days') AS workouts_week,
    (SELECT count(*)::int FROM exercises WHERE NOT archived) AS exercises,
    (SELECT count(*)::int FROM buddy_pairs WHERE ended_at IS NULL) AS active_pairs`)
  const s = rows[0]
  res.json({ users: s.users, suspended: s.suspended, workouts: s.workouts, workoutsThisWeek: s.workouts_week, exercises: s.exercises, activePairs: s.active_pairs })
})

router.get('/api/admin/users', async (req, res) => {
  const q = req.query.q ? `%${String(req.query.q).trim()}%` : null
  const { rows } = await query(
    `SELECT u.*, (SELECT count(*)::int FROM workouts w WHERE w.user_id = u.id AND w.finished_at IS NOT NULL) AS workout_count
     FROM users u WHERE ($1::text IS NULL OR u.email ILIKE $1 OR u.display_name ILIKE $1)
     ORDER BY u.created_at DESC LIMIT 200`, [q])
  res.json(rows.map((u) => ({ ...publicUser(u), workoutCount: u.workout_count })))
})

router.get('/api/admin/users/:id', async (req, res) => {
  const id = idParam(req.params.id)
  const { rows } = await query('SELECT * FROM users WHERE id = $1', [id])
  if (!rows[0]) throw notFound('User')
  const profile = await query('SELECT * FROM profiles WHERE user_id = $1', [id])
  const stats = await query(
    `SELECT count(*) FILTER (WHERE finished_at IS NOT NULL)::int AS workouts, max(finished_at) AS last_workout,
       (SELECT count(*)::int FROM meals WHERE user_id = $1) AS meals
     FROM workouts WHERE user_id = $1`, [id])
  res.json({
    user: publicUser(rows[0]),
    profile: profileOut(profile.rows[0]) || null,
    stats: { workouts: stats.rows[0].workouts, lastWorkout: stats.rows[0].last_workout, meals: stats.rows[0].meals }
  })
})

async function setStatus (req, res, status) {
  const id = idParam(req.params.id)
  if (id === req.user.id) throw new HttpError(400, 'You cannot change the status of your own account')

  const user = await transaction(async (client) => {
    const { rows } = await client.query(
      'UPDATE users SET status = $2 WHERE id = $1 RETURNING *',
      [id, status]
    )
    if (!rows[0]) throw notFound('User')

    if (status === 'suspended') {
      await client.query(
        `UPDATE buddy_requests
         SET status = 'cancelled', answered_at = now()
         WHERE status = 'pending'
         AND (from_user_id = $1 OR to_user_id = $1)`,
        [id]
      )

      await client.query(
        `UPDATE buddy_pairs
         SET ended_at = now()
         WHERE ended_at IS NULL
         AND (user_a_id = $1 OR user_b_id = $1)`,
        [id]
      )
    }

    return rows[0]
  })

  res.json(publicUser(user))
}

router.post('/api/admin/users/:id/suspend', (req, res) => setStatus(req, res, 'suspended'))
router.post('/api/admin/users/:id/reactivate', (req, res) => setStatus(req, res, 'active'))

router.delete('/api/admin/users/:id', async (req, res) => {
  const id = idParam(req.params.id)
  if (id === req.user.id) throw new HttpError(400, 'You cannot delete your own account here')
  const { rowCount } = await query('DELETE FROM users WHERE id = $1', [id])
  if (!rowCount) throw notFound('User')
  res.status(204).end()
})

export default router
