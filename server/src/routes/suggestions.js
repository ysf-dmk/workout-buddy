import { Router } from 'express'
import { z } from 'zod'
import { query, transaction } from '../db/pool.js'
import { HttpError, idParam, notFound, parse } from '../lib/http.js'
import { requireAuth } from '../middleware/auth.js'

const router = Router()
router.use('/api/suggestions', requireAuth)

const out = (s) => ({
  id: s.id,
  exerciseId: s.exercise_id,
  name: s.name,
  nameFr: s.name_fr,
  status: s.status,
  suggested: { reps: s.suggested_reps, weightKg: s.suggested_weight_kg },
  current: s.target_reps != null ? { sets: s.target_sets, reps: s.target_reps, weightKg: s.target_weight_kg } : null,
  createdAt: s.created_at
})

const SELECT = `SELECT s.*, e.name, e.name_fr, t.target_sets, t.target_reps, t.target_weight_kg
  FROM suggestions s JOIN exercises e ON e.id = s.exercise_id
  LEFT JOIN targets t ON t.user_id = s.user_id AND t.exercise_id = s.exercise_id`

router.get('/api/suggestions', async (req, res) => {
  const status = ['pending', 'accepted', 'dismissed'].includes(req.query.status) ? req.query.status : 'pending'
  const { rows } = await query(`${SELECT} WHERE s.user_id = $1 AND s.status = $2 ORDER BY s.created_at DESC`, [req.user.id, status])
  res.json(rows.map(out))
})

async function pending (id, userId, client) {
  const { rows } = await client.query('SELECT * FROM suggestions WHERE id = $1 AND user_id = $2 FOR UPDATE', [id, userId])
  if (!rows[0]) throw notFound('Suggestion')
  if (rows[0].status !== 'pending') throw new HttpError(409, 'This suggestion was already answered')
  return rows[0]
}

router.post('/api/suggestions/:id/accept', async (req, res) => {
  const id = idParam(req.params.id)
  const data = parse(z.object({ reps: z.number().int().min(1).max(100).optional(), weightKg: z.number().min(0).max(1000).optional() }), req.body)
  await transaction(async (client) => {
    const s = await pending(id, req.user.id, client)
    const reps = data.reps ?? s.suggested_reps
    const weight = data.weightKg ?? s.suggested_weight_kg
    await client.query(
      'UPDATE targets SET target_reps = $3, target_weight_kg = $4, updated_at = now() WHERE user_id = $1 AND exercise_id = $2',
      [req.user.id, s.exercise_id, reps, weight])
    await client.query('UPDATE suggestions SET status = \'accepted\', suggested_reps = $2, suggested_weight_kg = $3 WHERE id = $1', [id, reps, weight])
  })
  const { rows } = await query(`${SELECT} WHERE s.id = $1`, [id])
  res.json(out(rows[0]))
})

router.post('/api/suggestions/:id/dismiss', async (req, res) => {
  const id = idParam(req.params.id)
  await transaction(async (client) => {
    await pending(id, req.user.id, client)
    await client.query('UPDATE suggestions SET status = \'dismissed\' WHERE id = $1', [id])
  })
  const { rows } = await query(`${SELECT} WHERE s.id = $1`, [id])
  res.json(out(rows[0]))
})

export default router
