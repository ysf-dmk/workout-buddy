import { Router } from 'express'
import { z } from 'zod'
import { query, transaction } from '../db/pool.js'
import { idParam, notFound, parse } from '../lib/http.js'
import { requireAuth } from '../middleware/auth.js'

const router = Router()
router.use('/api/templates', requireAuth)

const itemSchema = z.object({ exerciseId: z.number().int().positive(), targetSets: z.number().int().min(1).max(20).default(3) })
const templateSchema = z.object({
  name: z.string().trim().min(1).max(60),
  exercises: z.array(itemSchema).min(1, 'Add at least one exercise').max(30)
})

async function loadTemplates (userId, id) {
  const { rows } = await query(
    `SELECT t.id, t.name, t.created_at, te.exercise_id, te.target_sets, te.position, e.name AS exercise_name, e.name_fr, e.muscle_group, e.archived
     FROM templates t LEFT JOIN template_exercises te ON te.template_id = t.id LEFT JOIN exercises e ON e.id = te.exercise_id
     WHERE t.user_id = $1 AND ($2::int IS NULL OR t.id = $2) ORDER BY t.created_at DESC, te.position`, [userId, id ?? null])
  const map = new Map()
  for (const r of rows) {
    if (!map.has(r.id)) map.set(r.id, { id: r.id, name: r.name, createdAt: r.created_at, exercises: [] })
    if (r.exercise_id) map.get(r.id).exercises.push({ exerciseId: r.exercise_id, name: r.exercise_name, nameFr: r.name_fr, muscleGroup: r.muscle_group, targetSets: r.target_sets, archived: r.archived })
  }
  return [...map.values()]
}

async function writeItems (client, templateId, items) {
  await client.query('DELETE FROM template_exercises WHERE template_id = $1', [templateId])
  for (const [i, item] of items.entries()) {
    const e = await client.query('SELECT id FROM exercises WHERE id = $1 AND NOT archived', [item.exerciseId])
    if (!e.rows[0]) throw notFound('Exercise')
    await client.query('INSERT INTO template_exercises (template_id, exercise_id, position, target_sets) VALUES ($1, $2, $3, $4)', [templateId, item.exerciseId, i, item.targetSets])
  }
}

router.get('/api/templates', async (req, res) => {
  res.json(await loadTemplates(req.user.id))
})

router.post('/api/templates/:id/duplicate', async (req, res) => {
  const [source] = await loadTemplates(req.user.id, idParam(req.params.id))
  if (!source) throw notFound('Template')
  const name = `${source.name} (copy)`.slice(0, 60)
  const id = await transaction(async (client) => {
    const { rows } = await client.query('INSERT INTO templates (user_id, name) VALUES ($1, $2) RETURNING id', [req.user.id, name])
    await client.query(
      `INSERT INTO template_exercises (template_id, exercise_id, position, target_sets)
       SELECT $1, exercise_id, position, target_sets FROM template_exercises WHERE template_id = $2`, [rows[0].id, source.id])
    return rows[0].id
  })
  const [copy] = await loadTemplates(req.user.id, id)
  res.status(201).json(copy)
})

router.get('/api/templates/:id', async (req, res) => {
  const [t] = await loadTemplates(req.user.id, idParam(req.params.id))
  if (!t) throw notFound('Template')
  res.json(t)
})

router.post('/api/templates', async (req, res) => {
  const data = parse(templateSchema, req.body)
  const id = await transaction(async (client) => {
    const { rows } = await client.query('INSERT INTO templates (user_id, name) VALUES ($1, $2) RETURNING id', [req.user.id, data.name])
    await writeItems(client, rows[0].id, data.exercises)
    return rows[0].id
  })
  const [t] = await loadTemplates(req.user.id, id)
  res.status(201).json(t)
})

router.post('/api/templates/from-workout/:workoutId', async (req, res) => {
  const { name } = parse(z.object({ name: templateSchema.shape.name }), req.body)
  const workoutId = idParam(req.params.workoutId)
  const w = await query('SELECT id FROM workouts WHERE id = $1 AND user_id = $2', [workoutId, req.user.id])
  if (!w.rows[0]) throw notFound('Workout')
  const { rows: items } = await query(
    `SELECT we.exercise_id, GREATEST((SELECT count(*)::int FROM sets s WHERE s.workout_exercise_id = we.id), 1) AS sets
     FROM workout_exercises we JOIN exercises e ON e.id = we.exercise_id
     WHERE we.workout_id = $1 AND NOT e.archived ORDER BY we.position, we.id`, [workoutId])
  const data = parse(templateSchema, { name, exercises: items.map((i) => ({ exerciseId: i.exercise_id, targetSets: Math.min(i.sets, 20) })) })
  const id = await transaction(async (client) => {
    const { rows } = await client.query('INSERT INTO templates (user_id, name) VALUES ($1, $2) RETURNING id', [req.user.id, data.name])
    await writeItems(client, rows[0].id, data.exercises)
    return rows[0].id
  })
  const [t] = await loadTemplates(req.user.id, id)
  res.status(201).json(t)
})

router.put('/api/templates/:id', async (req, res) => {
  const id = idParam(req.params.id)
  const data = parse(templateSchema.partial(), req.body)
  await transaction(async (client) => {
    const { rows } = await client.query('UPDATE templates SET name = COALESCE($3, name) WHERE id = $1 AND user_id = $2 RETURNING id', [id, req.user.id, data.name ?? null])
    if (!rows[0]) throw notFound('Template')
    if (data.exercises) await writeItems(client, id, data.exercises)
  })
  const [t] = await loadTemplates(req.user.id, id)
  res.json(t)
})

router.delete('/api/templates/:id', async (req, res) => {
  const { rowCount } = await query('DELETE FROM templates WHERE id = $1 AND user_id = $2', [idParam(req.params.id), req.user.id])
  if (!rowCount) throw notFound('Template')
  res.status(204).end()
})

export default router
