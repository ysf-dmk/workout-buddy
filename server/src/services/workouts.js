import { query, transaction } from '../db/pool.js'
import { HttpError, notFound } from '../lib/http.js'
import { initialTarget, isImprovement, nextTarget, personalRecord, sessionStats, shouldSuggest } from '../lib/progression.js'
import { exerciseSessions } from './history.js'
import { notify } from './notify.js'
import { activePair } from './buddy.js'

function outgrew (achieved, target) {
  if (achieved.sets < target.sets) return false
  if (achieved.weight > target.weight) return achieved.reps >= target.reps
  return achieved.weight === target.weight && target.weight === 0 && achieved.reps > target.reps
}

export async function loadWorkout (workoutId, userId, { forViewer = false } = {}) {
  const { rows } = await query('SELECT * FROM workouts WHERE id = $1 AND user_id = $2', [workoutId, userId])
  const w = rows[0]
  if (!w) throw notFound('Workout')
  const ex = await query(
    `SELECT we.id, we.exercise_id, we.position, e.name, e.name_fr, e.muscle_group, e.equipment
     FROM workout_exercises we JOIN exercises e ON e.id = we.exercise_id
     WHERE we.workout_id = $1 ORDER BY we.position, we.id`, [workoutId])
  const sets = await query(
    `SELECT s.* FROM sets s JOIN workout_exercises we ON we.id = s.workout_exercise_id
     WHERE we.workout_id = $1 ORDER BY s.id`, [workoutId])
  let targets = { rows: [] }
  let last = { rows: [] }
  if (!forViewer && !w.finished_at) {
    targets = await query('SELECT * FROM targets WHERE user_id = $1', [userId])
    last = await query(
      `SELECT DISTINCT ON (we.exercise_id) we.exercise_id, w.id AS workout_id
       FROM workouts w JOIN workout_exercises we ON we.workout_id = w.id
       WHERE w.user_id = $1 AND w.finished_at IS NOT NULL AND w.id <> $2
       ORDER BY we.exercise_id, w.finished_at DESC`, [userId, workoutId])
  }
  const lastSets = {}
  for (const l of last.rows) {
    const r = await query(
      `SELECT s.reps, s.weight_kg FROM sets s JOIN workout_exercises we ON we.id = s.workout_exercise_id
       WHERE we.workout_id = $1 AND we.exercise_id = $2 ORDER BY s.id`, [l.workout_id, l.exercise_id])
    lastSets[l.exercise_id] = r.rows.map((s) => ({ reps: s.reps, weightKg: s.weight_kg }))
  }
  const targetBy = Object.fromEntries(targets.rows.map((t) => [t.exercise_id, { sets: t.target_sets, reps: t.target_reps, weightKg: t.target_weight_kg }]))
  const exercises = ex.rows.map((e) => ({
    id: e.id,
    exerciseId: e.exercise_id,
    name: e.name,
    nameFr: e.name_fr,
    muscleGroup: e.muscle_group,
    equipment: e.equipment,
    position: e.position,
    sets: sets.rows.filter((s) => s.workout_exercise_id === e.id).map((s) => ({ id: s.id, reps: s.reps, weightKg: s.weight_kg })),
    ...(!forViewer && !w.finished_at && { target: targetBy[e.exercise_id] || null, lastTime: lastSets[e.exercise_id] || null })
  }))
  return { ...workoutSummary(w, exercises), exercises }
}

export function workoutSummary (w, exercises) {
  const allSets = exercises.flatMap((e) => e.sets)
  return {
    id: w.id,
    name: w.name,
    templateId: w.template_id,
    startedAt: w.started_at,
    finishedAt: w.finished_at,
    shared: w.shared,
    exerciseCount: exercises.length,
    setCount: allSets.length,
    volumeKg: allSets.reduce((sum, s) => sum + s.reps * s.weightKg, 0),
    durationMin: w.finished_at ? Math.max(1, Math.round((new Date(w.finished_at) - new Date(w.started_at)) / 60000)) : null
  }
}

export async function assertOpenWorkout (workoutId, userId, client) {
  const run = client ? client.query.bind(client) : query
  const { rows } = await run('SELECT * FROM workouts WHERE id = $1 AND user_id = $2', [workoutId, userId])
  if (!rows[0]) throw notFound('Workout')
  if (rows[0].finished_at) throw new HttpError(409, 'This workout is already finished')
  return rows[0]
}

export async function finishWorkout (userId, workoutId, shared) {
  const result = await transaction(async (client) => {
    const workout = await assertOpenWorkout(workoutId, userId, client)
    const { rows: exRows } = await client.query(
      `SELECT DISTINCT we.exercise_id, e.name, e.name_fr FROM workout_exercises we
       JOIN exercises e ON e.id = we.exercise_id
       JOIN sets s ON s.workout_exercise_id = we.id WHERE we.workout_id = $1`, [workoutId])
    if (!exRows.length) throw new HttpError(400, 'Log at least one set before finishing')
    const previous = {}
    for (const e of exRows) previous[e.exercise_id] = personalRecord(await exerciseSessions(userId, e.exercise_id, { client }))
    await client.query(
      'DELETE FROM workout_exercises we WHERE workout_id = $1 AND NOT EXISTS (SELECT 1 FROM sets s WHERE s.workout_exercise_id = we.id)', [workoutId])
    const { rows } = await client.query(
      'UPDATE workouts SET finished_at = now(), shared = COALESCE($2, shared) WHERE id = $1 RETURNING *', [workoutId, shared ?? null])

    const newRecords = []
    const suggestions = []
    for (const e of exRows) {
      const sessions = await exerciseSessions(userId, e.exercise_id, { client })
      const current = sessions[sessions.length - 1]
      const stats = sessionStats(current.sets)
      const before = previous[e.exercise_id]
      if (before && isImprovement(stats, { topWeight: before.weight, topReps: before.reps })) {
        newRecords.push({ exerciseId: e.exercise_id, name: e.name, nameFr: e.name_fr, weightKg: stats.topWeight, reps: stats.topReps, previous: { weightKg: before.weight, reps: before.reps } })
      }
      const t = await client.query('SELECT * FROM targets WHERE user_id = $1 AND exercise_id = $2', [userId, e.exercise_id])
      if (!t.rows[0]) {
        const init = initialTarget(current.sets)
        await client.query(
          'INSERT INTO targets (user_id, exercise_id, target_sets, target_reps, target_weight_kg) VALUES ($1, $2, $3, $4, $5)',
          [userId, e.exercise_id, init.sets, init.reps, init.weight])
        continue
      }
      const target = { sets: t.rows[0].target_sets, reps: t.rows[0].target_reps, weight: t.rows[0].target_weight_kg }
      const achieved = initialTarget(current.sets)
      if (outgrew(achieved, target)) {
        await client.query(
          'UPDATE targets SET target_sets = $3, target_reps = $4, target_weight_kg = $5, updated_at = now() WHERE user_id = $1 AND exercise_id = $2',
          [userId, e.exercise_id, Math.max(achieved.sets, target.sets), achieved.reps, achieved.weight])
        await client.query(
          'UPDATE suggestions SET status = \'accepted\' WHERE user_id = $1 AND exercise_id = $2 AND status = \'pending\'', [userId, e.exercise_id])
        continue
      }
      const { rows: sRows } = await client.query(
        'SELECT max(created_at) AS last, bool_or(status = \'pending\') AS pending FROM suggestions WHERE user_id = $1 AND exercise_id = $2',
        [userId, e.exercise_id])
      if (sRows[0].pending) continue
      const since = [t.rows[0].updated_at, sRows[0].last].filter(Boolean).sort((a, b) => b - a)[0]
      const recent = sessions.filter((s) => s.date > since)
      if (shouldSuggest(recent, target)) {
        const next = nextTarget(target)
        const ins = await client.query(
          `INSERT INTO suggestions (user_id, exercise_id, suggested_reps, suggested_weight_kg, based_on_workout_id)
           VALUES ($1, $2, $3, $4, $5) RETURNING *`, [userId, e.exercise_id, next.reps, next.weight, workoutId])
        suggestions.push({ id: ins.rows[0].id, exerciseId: e.exercise_id, name: e.name, nameFr: e.name_fr, reps: next.reps, weightKg: next.weight })
      }
    }
    return { workout: rows[0], newRecords, suggestions, wasShared: rows[0].shared, name: workout.name }
  })

  if (result.wasShared) {
    const pair = await activePair(userId)
    if (pair) {
      const { rows } = await query('SELECT display_name FROM users WHERE id = $1', [userId])
      await notify(pair.buddyId, 'buddy_workout', { workoutId, buddyName: rows[0].display_name, workoutName: result.name }, { dedupeKey: `buddy_workout:${workoutId}` })
    }
  }
  const detail = await loadWorkout(workoutId, userId)
  return { workout: detail, newRecords: result.newRecords, suggestions: result.suggestions }
}
