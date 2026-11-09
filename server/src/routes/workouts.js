import { Router } from 'express'
import { z } from 'zod'
import { query, transaction } from '../db/pool.js'
import { HttpError, idParam, notFound, parse } from '../lib/http.js'
import { requireAuth } from '../middleware/auth.js'
import { assertOpenWorkout, finishWorkout, loadWorkout, workoutSummary } from '../services/workouts.js'

const router = Router()
router.use('/api/workouts', requireAuth)

const setFields = {
  reps: z.number().int().min(0).max(1000),
  weightKg: z.number().min(0).max(1000)
}
const setSchema = z.object({ ...setFields, weightKg: setFields.weightKg.default(0) })
const setUpdateSchema = z.object(setFields).partial()

router.get('/api/workouts', async (req, res) => {
  const limit = Math.min(Number(req.query.limit) || 50, 200)
  const offset = Math.max(Number(req.query.offset) || 0, 0)

  const { from, to } = req.query

  const isValidDate = (date) =>
    typeof date === 'string' &&
    /^\d{4}-\d{2}-\d{2}$/.test(date) &&
    !Number.isNaN(Date.parse(`${date}T00:00:00.000Z`)) &&
    new Date(`${date}T00:00:00.000Z`).toISOString().slice(0, 10) === date

  if ((from && !isValidDate(from)) || (to && !isValidDate(to))) {
    throw new HttpError(400, 'Invalid date format. Use YYYY-MM-DD')
  }

  if (from && to && from > to) {
    throw new HttpError(400, 'The from date must be before or equal to the to date')
  }

  const { rows } = await query(
    `SELECT w.*,
       (SELECT count(*)::int FROM workout_exercises we WHERE we.workout_id = w.id) AS exercise_count,
       (SELECT count(*)::int FROM sets s JOIN workout_exercises we ON we.id = s.workout_exercise_id WHERE we.workout_id = w.id) AS set_count,
       (SELECT COALESCE(sum(s.reps * s.weight_kg), 0) FROM sets s JOIN workout_exercises we ON we.id = s.workout_exercise_id WHERE we.workout_id = w.id) AS volume,
       (SELECT array_agg(e.name ORDER BY we.position) FROM workout_exercises we JOIN exercises e ON e.id = we.exercise_id WHERE we.workout_id = w.id) AS exercise_names
     FROM workouts w
     WHERE w.user_id = $1
       AND w.finished_at IS NOT NULL
       AND ($2::date IS NULL OR w.finished_at >= $2::date)
       AND ($3::date IS NULL OR w.finished_at < ($3::date + INTERVAL '1 day'))
     ORDER BY w.finished_at DESC
     LIMIT $4 OFFSET $5`,
    [req.user.id, from || null, to || null, limit, offset]
  )

  res.json(rows.map((w) => ({
    id: w.id,
    name: w.name,
    startedAt: w.started_at,
    finishedAt: w.finished_at,
    shared: w.shared,
    exerciseCount: w.exercise_count,
    setCount: w.set_count,
    volumeKg: Number(w.volume),
    exerciseNames: w.exercise_names || [],
    durationMin: Math.max(1, Math.round((new Date(w.finished_at) - new Date(w.started_at)) / 60000))
  })))
})

router.get('/api/workouts/active', async (req, res) => {
  const { rows } = await query('SELECT id FROM workouts WHERE user_id = $1 AND finished_at IS NULL ORDER BY started_at DESC LIMIT 1', [req.user.id])
  if (!rows[0]) throw notFound('Active workout')
  res.json(await loadWorkout(rows[0].id, req.user.id))
})

router.get('/api/workouts/:id', async (req, res) => {
  res.json(await loadWorkout(idParam(req.params.id), req.user.id))
})

router.post('/api/workouts', async (req, res) => {
  const data = parse(z.object({ templateId: z.number().int().positive().optional(), name: z.string().trim().max(60).optional() }), req.body)
  const id = await transaction(async (client) => {
    const active = await client.query('SELECT id FROM workouts WHERE user_id = $1 AND finished_at IS NULL', [req.user.id])
    if (active.rows[0]) throw new HttpError(409, 'A workout is already in progress')
    let name = data.name || null
    let exercises = []
    if (data.templateId) {
      const t = await client.query('SELECT * FROM templates WHERE id = $1 AND user_id = $2', [data.templateId, req.user.id])
      if (!t.rows[0]) throw notFound('Template')
      name = name || t.rows[0].name
      exercises = (await client.query(
        `SELECT te.exercise_id FROM template_exercises te JOIN exercises e ON e.id = te.exercise_id
         WHERE te.template_id = $1 AND NOT e.archived ORDER BY te.position`, [data.templateId])).rows
    }
    const w = await client.query('INSERT INTO workouts (user_id, template_id, name) VALUES ($1, $2, $3) RETURNING id', [req.user.id, data.templateId ?? null, name])
    for (const [i, e] of exercises.entries()) {
      await client.query('INSERT INTO workout_exercises (workout_id, exercise_id, position) VALUES ($1, $2, $3)', [w.rows[0].id, e.exercise_id, i])
    }
    return w.rows[0].id
  })
  res.status(201).json(await loadWorkout(id, req.user.id))
})

router.put('/api/workouts/:id', async (req, res) => {
  const data = parse(z.object({ name: z.string().trim().max(60).nullable().optional(), shared: z.boolean().optional() }), req.body)
  const id = idParam(req.params.id)
  const { rowCount } = await query(
    `UPDATE workouts SET name = CASE WHEN $3 THEN $4 ELSE name END, shared = COALESCE($5, shared)
     WHERE id = $1 AND user_id = $2`, [id, req.user.id, data.name !== undefined, data.name ?? null, data.shared ?? null])
  if (!rowCount) throw notFound('Workout')
  res.json(await loadWorkout(id, req.user.id))
})

router.delete('/api/workouts/:id', async (req, res) => {
  const { rowCount } = await query('DELETE FROM workouts WHERE id = $1 AND user_id = $2', [idParam(req.params.id), req.user.id])
  if (!rowCount) throw notFound('Workout')
  res.status(204).end()
})

router.post('/api/workouts/:id/exercises', async (req, res) => {
  const id = idParam(req.params.id)
  const { exerciseId } = parse(z.object({ exerciseId: z.number().int().positive() }), req.body)
  await assertOpenWorkout(id, req.user.id)
  const e = await query('SELECT id FROM exercises WHERE id = $1 AND NOT archived', [exerciseId])
  if (!e.rows[0]) throw notFound('Exercise')
  await query(
    `INSERT INTO workout_exercises (workout_id, exercise_id, position)
     VALUES ($1, $2, (SELECT COALESCE(max(position) + 1, 0) FROM workout_exercises WHERE workout_id = $1))`, [id, exerciseId])
  res.status(201).json(await loadWorkout(id, req.user.id))
})

router.delete('/api/workouts/:id/exercises/:entryId', async (req, res) => {
  const id = idParam(req.params.id)
  await assertOpenWorkout(id, req.user.id)
  const { rowCount } = await query('DELETE FROM workout_exercises WHERE id = $1 AND workout_id = $2', [idParam(req.params.entryId), id])
  if (!rowCount) throw notFound('Exercise entry')
  res.status(204).end()
})

router.post('/api/workouts/:id/exercises/:entryId/sets', async (req, res) => {
  const id = idParam(req.params.id)
  const data = parse(setSchema, req.body)
  await assertOpenWorkout(id, req.user.id)
  const entry = await query('SELECT id FROM workout_exercises WHERE id = $1 AND workout_id = $2', [idParam(req.params.entryId), id])
  if (!entry.rows[0]) throw notFound('Exercise entry')
  const { rows } = await query('INSERT INTO sets (workout_exercise_id, reps, weight_kg) VALUES ($1, $2, $3) RETURNING *', [entry.rows[0].id, data.reps, data.weightKg])
  res.status(201).json({ id: rows[0].id, reps: rows[0].reps, weightKg: rows[0].weight_kg })
})

async function ownedSet (workoutId, setId) {
  const { rows } = await query(
    'SELECT s.id FROM sets s JOIN workout_exercises we ON we.id = s.workout_exercise_id WHERE s.id = $1 AND we.workout_id = $2', [setId, workoutId])
  if (!rows[0]) throw notFound('Set')
}

router.put('/api/workouts/:id/sets/:setId', async (req, res) => {
  const id = idParam(req.params.id)
  const setId = idParam(req.params.setId)
  const data = parse(setUpdateSchema, req.body)
  await assertOpenWorkout(id, req.user.id)
  await ownedSet(id, setId)
  const { rows } = await query(
    'UPDATE sets SET reps = COALESCE($2, reps), weight_kg = COALESCE($3, weight_kg) WHERE id = $1 RETURNING *', [setId, data.reps ?? null, data.weightKg ?? null])
  res.json({ id: rows[0].id, reps: rows[0].reps, weightKg: rows[0].weight_kg })
})

router.delete('/api/workouts/:id/sets/:setId', async (req, res) => {
  const id = idParam(req.params.id)
  const setId = idParam(req.params.setId)
  await assertOpenWorkout(id, req.user.id)
  await ownedSet(id, setId)
  await query('DELETE FROM sets WHERE id = $1', [setId])
  res.status(204).end()
})

router.post('/api/workouts/:id/finish', async (req, res) => {
  const { shared } = parse(z.object({ shared: z.boolean().optional() }), req.body)
  res.json(await finishWorkout(req.user.id, idParam(req.params.id), shared))
})

export { workoutSummary }
export default router
