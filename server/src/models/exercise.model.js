import { query } from '../db/pool.js'

export async function listExercises ({ muscle, equipment, q }) {
  const params = []
  const where = ['NOT archived']
  if (muscle) {
    params.push(muscle)
    where.push(`muscle_group = $${params.length}`)
  }
  if (equipment) {
    params.push(equipment)
    where.push(`equipment = $${params.length}`)
  }
  if (q) {
    params.push(`%${String(q).trim()}%`)
    where.push(`(name ILIKE $${params.length} OR name_fr ILIKE $${params.length})`)
  }
  const { rows } = await query(`SELECT * FROM exercises WHERE ${where.join(' AND ')} ORDER BY name`, params)
  return rows
}

export async function findExercise (id, { activeOnly = false } = {}) {
  const { rows } = await query(
    activeOnly ? 'SELECT * FROM exercises WHERE id = $1 AND NOT archived' : 'SELECT * FROM exercises WHERE id = $1',
    [id]
  )
  return rows[0]
}

export async function hasActiveExerciseName (name, exceptId) {
  const params = exceptId === undefined ? [name] : [name, exceptId]
  const { rows } = await query(
    `SELECT id FROM exercises WHERE LOWER(name) = LOWER($1) AND NOT archived${exceptId === undefined ? '' : ' AND id <> $2'} LIMIT 1`,
    params
  )
  return rows.length > 0
}

export async function insertExercise (exercise) {
  const { name, nameFr = null, description, descriptionFr = null, muscleGroup, equipment, videoUrl = null } = exercise
  const { rows } = await query(
    `INSERT INTO exercises (name, name_fr, description, description_fr, muscle_group, equipment, video_url)
     VALUES ($1, $2, $3, $4, $5, $6, $7) RETURNING *`,
    [name, nameFr, description, descriptionFr, muscleGroup, equipment, videoUrl]
  )
  return rows[0]
}

export async function updateActiveExercise (id, exercise) {
  const fields = {
    name: exercise.name,
    name_fr: exercise.nameFr,
    description: exercise.description,
    description_fr: exercise.descriptionFr,
    muscle_group: exercise.muscleGroup,
    equipment: exercise.equipment,
    video_url: exercise.videoUrl
  }
  const entries = Object.entries(fields).filter(([, value]) => value !== undefined)
  if (!entries.length) return findExercise(id, { activeOnly: true })
  const assignments = entries.map(([column], i) => `${column} = $${i + 2}`)
  const { rows } = await query(
    `UPDATE exercises SET ${assignments.join(', ')} WHERE id = $1 AND NOT archived RETURNING *`,
    [id, ...entries.map(([, value]) => value)]
  )
  return rows[0]
}

export async function archiveExercise (id) {
  const { rowCount } = await query('UPDATE exercises SET archived = true WHERE id = $1 AND NOT archived', [id])
  return rowCount > 0
}
