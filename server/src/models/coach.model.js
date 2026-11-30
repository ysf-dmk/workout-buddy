import { query } from '../db/pool.js'

// The last `limit` messages, oldest first.
export async function recentMessages (userId, limit) {
  const { rows } = await query(
    'SELECT * FROM (SELECT * FROM coach_messages WHERE user_id = $1 ORDER BY id DESC LIMIT $2) m ORDER BY id', [userId, limit])
  return rows
}

export async function addExchange (userId, content, reply) {
  const { rows } = await query(
    'INSERT INTO coach_messages (user_id, role, content) VALUES ($1, \'user\', $2), ($1, \'assistant\', $3) RETURNING *', [userId, content, reply])
  return rows
}

export async function clearMessages (userId) {
  await query('DELETE FROM coach_messages WHERE user_id = $1', [userId])
}

// Every logged set of the finished workouts of the last `days` days, newest first.
export async function recentSets (userId, days) {
  const { rows } = await query(
    `SELECT w.id, w.name, w.finished_at, e.id AS exercise_id, e.name AS exercise, s.reps, s.weight_kg
     FROM workouts w JOIN workout_exercises we ON we.workout_id = w.id JOIN exercises e ON e.id = we.exercise_id
     JOIN sets s ON s.workout_exercise_id = we.id
     WHERE w.user_id = $1 AND w.finished_at > now() - make_interval(days => $2)
     ORDER BY w.finished_at DESC, we.position, s.id`,
    [userId, days]
  )
  return rows
}
