import { query, transaction } from '../db/pool.js'
import { groupTemplateRows } from '../lib/templates.js'

async function load (userId, id = null) {
  const { rows } = await query(
    `SELECT t.id, t.name, t.created_at, te.exercise_id, te.target_sets, te.position,
            e.name AS exercise_name, e.name_fr, e.muscle_group, e.archived
     FROM templates t
     LEFT JOIN template_exercises te ON te.template_id = t.id
     LEFT JOIN exercises e ON e.id = te.exercise_id
     WHERE t.user_id = $1 AND ($2::int IS NULL OR t.id = $2)
     ORDER BY t.created_at DESC, te.position`,
    [userId, id]
  )
  return groupTemplateRows(rows)
}

export const listForUser = (userId) => load(userId)

export async function findForUser (userId, id) {
  const [template] = await load(userId, id)
  return template ?? null
}

// True when every exercise exists and is not archived.
export async function allExercisesActive (exerciseIds) {
  const ids = [...new Set(exerciseIds)]
  const { rows } = await query('SELECT count(*)::int AS n FROM exercises WHERE id = ANY($1::int[]) AND NOT archived', [ids])
  return rows[0].n === ids.length
}

async function writeItems (client, templateId, items) {
  await client.query('DELETE FROM template_exercises WHERE template_id = $1', [templateId])
  for (const [position, item] of items.entries()) {
    await client.query(
      'INSERT INTO template_exercises (template_id, exercise_id, position, target_sets) VALUES ($1, $2, $3, $4)',
      [templateId, item.exerciseId, position, item.targetSets]
    )
  }
}

export async function createTemplate (userId, { name, exercises }) {
  const id = await transaction(async (client) => {
    const { rows } = await client.query('INSERT INTO templates (user_id, name) VALUES ($1, $2) RETURNING id', [userId, name])
    await writeItems(client, rows[0].id, exercises)
    return rows[0].id
  })
  return findForUser(userId, id)
}

// Returns null when the template does not exist for this user.
export async function updateTemplate (userId, id, { name, exercises }) {
  const found = await transaction(async (client) => {
    const { rows } = await client.query(
      'UPDATE templates SET name = COALESCE($3, name) WHERE id = $1 AND user_id = $2 RETURNING id', [id, userId, name ?? null])
    if (!rows[0]) return false
    if (exercises) await writeItems(client, id, exercises)
    return true
  })
  return found ? findForUser(userId, id) : null
}

export async function duplicateTemplate (userId, source, name) {
  const id = await transaction(async (client) => {
    const { rows } = await client.query('INSERT INTO templates (user_id, name) VALUES ($1, $2) RETURNING id', [userId, name])
    await client.query(
      `INSERT INTO template_exercises (template_id, exercise_id, position, target_sets)
       SELECT $1, exercise_id, position, target_sets FROM template_exercises WHERE template_id = $2`,
      [rows[0].id, source.id]
    )
    return rows[0].id
  })
  return findForUser(userId, id)
}

export async function deleteTemplate (userId, id) {
  const { rowCount } = await query('DELETE FROM templates WHERE id = $1 AND user_id = $2', [id, userId])
  return rowCount > 0
}

// Exercises of a workout with the number of sets logged, or null when the workout is not the user's.
export async function workoutSetCounts (userId, workoutId) {
  const workout = await query('SELECT id FROM workouts WHERE id = $1 AND user_id = $2', [workoutId, userId])
  if (!workout.rows[0]) return null
  const { rows } = await query(
    `SELECT we.exercise_id, (SELECT count(*)::int FROM sets s WHERE s.workout_exercise_id = we.id) AS sets
     FROM workout_exercises we JOIN exercises e ON e.id = we.exercise_id
     WHERE we.workout_id = $1 AND NOT e.archived ORDER BY we.position, we.id`,
    [workoutId]
  )
  return rows
}
