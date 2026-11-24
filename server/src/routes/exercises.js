import { Router } from 'express'
import { z } from 'zod'
import { query } from '../db/pool.js'
import { HttpError, idParam, notFound, parse } from '../lib/http.js'
import { exerciseOut } from '../lib/serialize.js'
import { requireAdmin, requireAuth } from '../middleware/auth.js'

const router = Router()

export const MUSCLE_GROUPS = ['chest', 'back', 'shoulders', 'biceps', 'triceps', 'legs', 'glutes', 'core', 'full_body', 'cardio']
export const EQUIPMENT = ['barbell', 'dumbbell', 'machine', 'cable', 'bodyweight', 'kettlebell', 'band', 'other']

const youtube = z.string().trim().url().refine((u) => /^https:\/\/(www\.)?(youtube\.com|youtu\.be)\//.test(u), 'Must be a YouTube link')

const exerciseSchema = z.object({
  name: z.string().trim().min(2).max(80),
  nameFr: z.string().trim().max(80).nullable().optional(),
  description: z.string().trim().min(10).max(2000),
  descriptionFr: z.string().trim().max(2000).nullable().optional(),
  muscleGroup: z.enum(MUSCLE_GROUPS),
  equipment: z.enum(EQUIPMENT),
  videoUrl: youtube.nullable().optional()
})

router.get('/api/exercises', requireAuth, async (req, res) => {
  const { muscle, equipment, q } = req.query
  const params = []
  const where = ['NOT archived']
  if (muscle) { params.push(muscle); where.push(`muscle_group = $${params.length}`) }
  if (equipment) { params.push(equipment); where.push(`equipment = $${params.length}`) }
  if (q) { params.push(`%${String(q).trim()}%`); where.push(`(name ILIKE $${params.length} OR name_fr ILIKE $${params.length})`) }
  const { rows } = await query(`SELECT * FROM exercises WHERE ${where.join(' AND ')} ORDER BY name`, params)
  res.json(rows.map(exerciseOut))
})

router.get('/api/exercises/filters', requireAuth, (_req, res) => {
  res.json({ muscleGroups: MUSCLE_GROUPS, equipment: EQUIPMENT })
})

router.get('/api/exercises/:id', requireAuth, async (req, res) => {
  const { rows } = await query('SELECT * FROM exercises WHERE id = $1', [idParam(req.params.id)])
  if (!rows[0] || (rows[0].archived && req.user.role !== 'admin')) throw notFound('Exercise')
  res.json(exerciseOut(rows[0]))
})

router.post('/api/exercises', requireAuth, requireAdmin, async (req, res) => {
  const e = parse(exerciseSchema, req.body)

  const duplicate = await query(
    'SELECT id FROM exercises WHERE LOWER(name) = LOWER($1) AND NOT archived LIMIT 1',
    [e.name]
  )

  if (duplicate.rows.length) {
    throw new HttpError(409, 'An exercise with this name already exists')
  }

  const { rows } = await query(
    `INSERT INTO exercises (name, name_fr, description, description_fr, muscle_group, equipment, video_url)
     VALUES ($1, $2, $3, $4, $5, $6, $7) RETURNING *`,
    [e.name, e.nameFr ?? null, e.description, e.descriptionFr ?? null, e.muscleGroup, e.equipment, e.videoUrl ?? null]
  )

  res.status(201).json(exerciseOut(rows[0]))
})

router.put('/api/exercises/:id', requireAuth, requireAdmin, async (req, res) => {
  const e = parse(exerciseSchema.partial(), req.body)
  const id = idParam(req.params.id)

  const existing = await query(
    'SELECT id FROM exercises WHERE id = $1 AND NOT archived',
    [id]
  )

  if (!existing.rows.length) throw notFound('Exercise')

  if (e.name !== undefined) {
    const duplicate = await query(
      `SELECT id FROM exercises
       WHERE LOWER(name) = LOWER($1) AND NOT archived AND id <> $2
       LIMIT 1`,
      [e.name, id]
    )

    if (duplicate.rows.length) {
      throw new HttpError(409, 'An exercise with this name already exists')
    }
  }

  const fields = {
    name: e.name,
    name_fr: e.nameFr,
    description: e.description,
    description_fr: e.descriptionFr,
    muscle_group: e.muscleGroup,
    equipment: e.equipment,
    video_url: e.videoUrl
  }

  const entries = Object.entries(fields).filter(([, v]) => v !== undefined)
  const sets = entries.map(([k], i) => `${k} = $${i + 2}`)

  const { rows } = sets.length
    ? await query(`UPDATE exercises SET ${sets.join(', ')} WHERE id = $1 AND NOT archived RETURNING *`, [id, ...entries.map(([, v]) => v)])
    : await query('SELECT * FROM exercises WHERE id = $1 AND NOT archived', [id])

  if (!rows[0]) throw notFound('Exercise')

  res.json(exerciseOut(rows[0]))
})

router.delete('/api/exercises/:id', requireAuth, requireAdmin, async (req, res) => {
  const { rowCount } = await query('UPDATE exercises SET archived = true WHERE id = $1 AND NOT archived', [idParam(req.params.id)])
  if (!rowCount) throw notFound('Exercise')
  res.status(204).end()
})

export default router
