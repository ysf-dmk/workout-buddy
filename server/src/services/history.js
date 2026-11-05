import { query } from '../db/pool.js'

export async function exerciseSessions (userId, exerciseId, { after, client } = {}) {
  const run = client ? client.query.bind(client) : query
  const { rows } = await run(
    `SELECT w.id AS workout_id, w.finished_at, s.reps, s.weight_kg
     FROM workouts w
     JOIN workout_exercises we ON we.workout_id = w.id
     JOIN sets s ON s.workout_exercise_id = we.id
     WHERE w.user_id = $1 AND we.exercise_id = $2 AND w.finished_at IS NOT NULL
       AND ($3::timestamptz IS NULL OR w.finished_at > $3)
     ORDER BY w.finished_at, s.id`,
    [userId, exerciseId, after ?? null]
  )
  const sessions = []
  for (const r of rows) {
    let last = sessions[sessions.length - 1]
    if (!last || last.workoutId !== r.workout_id) {
      last = { workoutId: r.workout_id, date: r.finished_at, sets: [] }
      sessions.push(last)
    }
    last.sets.push({ reps: r.reps, weight_kg: r.weight_kg })
  }
  return sessions
}

export async function trainedDates (userId, timezone, days = 400) {
  const { rows } = await query(
    `SELECT DISTINCT to_char(finished_at AT TIME ZONE $2, 'YYYY-MM-DD') AS day
     FROM workouts WHERE user_id = $1 AND finished_at IS NOT NULL AND finished_at > now() - make_interval(days => $3)`,
    [userId, timezone, days]
  )
  return rows.map((r) => r.day)
}
