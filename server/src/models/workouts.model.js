import { query, transaction } from '../db/pool.js'
import { HttpError, notFound } from '../lib/http.js'

export async function listWorkouts (userId, from, to, limit, offset) {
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
    [userId, from || null, to || null, limit, offset]
  )
  return rows
}

export async function findActiveWorkout (userId) {
  const { rows } = await query(
    'SELECT id FROM workouts WHERE user_id = $1 AND finished_at IS NULL ORDER BY started_at DESC LIMIT 1',
    [userId]
  )
  return rows[0]
}

export async function createWorkout (userId, data) {
  return transaction(async (client) => {
    const active = await client.query(
      'SELECT id FROM workouts WHERE user_id = $1 AND finished_at IS NULL',
      [userId]
    )

    if (active.rows[0]) {
      throw new HttpError(409, 'A workout is already in progress')
    }

    let name = data.name || null
    let exercises = []

    if (data.templateId) {
      const t = await client.query(
        'SELECT * FROM templates WHERE id = $1 AND user_id = $2',
        [data.templateId, userId]
      )

      if (!t.rows[0]) throw notFound('Template')

      name = name || t.rows[0].name

      exercises = (await client.query(
        `SELECT te.exercise_id FROM template_exercises te
         JOIN exercises e ON e.id = te.exercise_id
         WHERE te.template_id = $1 AND NOT e.archived
         ORDER BY te.position`,
        [data.templateId]
      )).rows
    }

    const w = await client.query(
      'INSERT INTO workouts (user_id, template_id, name) VALUES ($1, $2, $3) RETURNING id',
      [userId, data.templateId ?? null, name]
    )

    for (const [i, e] of exercises.entries()) {
      await client.query(
        'INSERT INTO workout_exercises (workout_id, exercise_id, position) VALUES ($1, $2, $3)',
        [w.rows[0].id, e.exercise_id, i]
      )
    }

    return w.rows[0].id
  })
}

export async function updateWorkout (id, userId, data) {
  const { rowCount } = await query(
    `UPDATE workouts SET name = CASE WHEN $3 THEN $4 ELSE name END,
     shared = COALESCE($5, shared)
     WHERE id = $1 AND user_id = $2`,
    [id, userId, data.name !== undefined, data.name ?? null, data.shared ?? null]
  )
  return rowCount > 0
}

export async function deleteWorkout (id, userId) {
  const { rowCount } = await query(
    'DELETE FROM workouts WHERE id = $1 AND user_id = $2',
    [id, userId]
  )
  return rowCount > 0
}

export async function findAvailableExercise (exerciseId) {
  const { rows } = await query(
    'SELECT id FROM exercises WHERE id = $1 AND NOT archived',
    [exerciseId]
  )
  return rows[0]
}

export async function addWorkoutExercise (id, exerciseId) {
  await query(
    `INSERT INTO workout_exercises (workout_id, exercise_id, position)
     VALUES ($1, $2, (SELECT COALESCE(max(position) + 1, 0)
     FROM workout_exercises WHERE workout_id = $1))`,
    [id, exerciseId]
  )
}

export async function deleteWorkoutExercise (entryId, workoutId) {
  const { rowCount } = await query(
    'DELETE FROM workout_exercises WHERE id = $1 AND workout_id = $2',
    [entryId, workoutId]
  )
  return rowCount > 0
}

export async function findWorkoutExercise (entryId, workoutId) {
  const { rows } = await query(
    'SELECT id FROM workout_exercises WHERE id = $1 AND workout_id = $2',
    [entryId, workoutId]
  )
  return rows[0]
}

export async function createSet (entryId, data) {
  const { rows } = await query(
    'INSERT INTO sets (workout_exercise_id, reps, weight_kg) VALUES ($1, $2, $3) RETURNING *',
    [entryId, data.reps, data.weightKg]
  )
  return rows[0]
}

export async function findOwnedSet (workoutId, setId) {
  const { rows } = await query(
    `SELECT s.id FROM sets s
     JOIN workout_exercises we ON we.id = s.workout_exercise_id
     WHERE s.id = $1 AND we.workout_id = $2`,
    [setId, workoutId]
  )
  return rows[0]
}

export async function updateSet (setId, data) {
  const { rows } = await query(
    'UPDATE sets SET reps = COALESCE($2, reps), weight_kg = COALESCE($3, weight_kg) WHERE id = $1 RETURNING *',
    [setId, data.reps ?? null, data.weightKg ?? null]
  )
  return rows[0]
}

export async function deleteSet (setId) {
  await query('DELETE FROM sets WHERE id = $1', [setId])
}

export async function findWorkout (workoutId, userId, client) {
  const run = client ? client.query.bind(client) : query
  const { rows } = await run(
    'SELECT * FROM workouts WHERE id = $1 AND user_id = $2',
    [workoutId, userId]
  )
  return rows[0]
}

export async function getWorkoutExercises (workoutId) {
  const { rows } = await query(
    `SELECT we.id, we.exercise_id, we.position, e.name,
       e.name_fr, e.muscle_group, e.equipment
     FROM workout_exercises we
     JOIN exercises e ON e.id = we.exercise_id
     WHERE we.workout_id = $1
     ORDER BY we.position, we.id`,
    [workoutId]
  )
  return rows
}

export async function getWorkoutSets (workoutId) {
  const { rows } = await query(
    `SELECT s.* FROM sets s
     JOIN workout_exercises we ON we.id = s.workout_exercise_id
     WHERE we.workout_id = $1 ORDER BY s.id`,
    [workoutId]
  )
  return rows
}

export async function getTargets (userId) {
  const { rows } = await query(
    'SELECT * FROM targets WHERE user_id = $1',
    [userId]
  )
  return rows
}

export async function getPreviousWorkouts (userId, workoutId) {
  const { rows } = await query(
    `SELECT DISTINCT ON (we.exercise_id)
       we.exercise_id, w.id AS workout_id
     FROM workouts w
     JOIN workout_exercises we ON we.workout_id = w.id
     WHERE w.user_id = $1
       AND w.finished_at IS NOT NULL AND w.id <> $2
     ORDER BY we.exercise_id, w.finished_at DESC`,
    [userId, workoutId]
  )
  return rows
}

export async function getPreviousSets (workoutId, exerciseId) {
  const { rows } = await query(
    `SELECT s.reps, s.weight_kg FROM sets s
     JOIN workout_exercises we ON we.id = s.workout_exercise_id
     WHERE we.workout_id = $1 AND we.exercise_id = $2
     ORDER BY s.id`,
    [workoutId, exerciseId]
  )
  return rows
}

export async function getCompletedExercises (client, workoutId) {
  const { rows } = await client.query(
    `SELECT DISTINCT we.exercise_id, e.name, e.name_fr
     FROM workout_exercises we
     JOIN exercises e ON e.id = we.exercise_id
     JOIN sets s ON s.workout_exercise_id = we.id
     WHERE we.workout_id = $1`,
    [workoutId]
  )
  return rows
}

export async function removeEmptyExercises (client, workoutId) {
  await client.query(
    `DELETE FROM workout_exercises we
     WHERE workout_id = $1 AND NOT EXISTS
     (SELECT 1 FROM sets s WHERE s.workout_exercise_id = we.id)`,
    [workoutId]
  )
}

export async function markWorkoutFinished (client, workoutId, shared) {
  const { rows } = await client.query(
    `UPDATE workouts SET finished_at = now(),
     shared = COALESCE($2, shared)
     WHERE id = $1 RETURNING *`,
    [workoutId, shared ?? null]
  )
  return rows[0]
}

export async function findTarget (client, userId, exerciseId) {
  const { rows } = await client.query(
    'SELECT * FROM targets WHERE user_id = $1 AND exercise_id = $2',
    [userId, exerciseId]
  )
  return rows[0]
}

export async function createTarget (client, userId, exerciseId, target) {
  await client.query(
    `INSERT INTO targets
     (user_id, exercise_id, target_sets, target_reps, target_weight_kg)
     VALUES ($1, $2, $3, $4, $5)`,
    [userId, exerciseId, target.sets, target.reps, target.weight]
  )
}

export async function updateTarget (client, userId, exerciseId, target) {
  await client.query(
    `UPDATE targets SET target_sets = $3, target_reps = $4,
     target_weight_kg = $5, updated_at = now()
     WHERE user_id = $1 AND exercise_id = $2`,
    [userId, exerciseId, target.sets, target.reps, target.weight]
  )
}

export async function acceptPendingSuggestions (client, userId, exerciseId) {
  await client.query(
    `UPDATE suggestions SET status = 'accepted'
     WHERE user_id = $1 AND exercise_id = $2 AND status = 'pending'`,
    [userId, exerciseId]
  )
}

export async function getSuggestionState (client, userId, exerciseId) {
  const { rows } = await client.query(
    `SELECT max(created_at) AS last,
     bool_or(status = 'pending') AS pending
     FROM suggestions WHERE user_id = $1 AND exercise_id = $2`,
    [userId, exerciseId]
  )
  return rows[0]
}

export async function insertSuggestion (client, userId, exerciseId, target, workoutId) {
  const { rows } = await client.query(
    `INSERT INTO suggestions
     (user_id, exercise_id, suggested_reps,
      suggested_weight_kg, based_on_workout_id)
     VALUES ($1, $2, $3, $4, $5) RETURNING *`,
    [userId, exerciseId, target.reps, target.weight, workoutId]
  )
  return rows[0]
}

export async function getUserDisplayName (userId) {
  const { rows } = await query(
    'SELECT display_name FROM users WHERE id = $1',
    [userId]
  )
  return rows[0].display_name
}
