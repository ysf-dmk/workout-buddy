import { query, transaction } from '../db/pool.js'

export async function listCandidates (userId) {
  const { rows } = await query(
    `SELECT u.id, u.display_name, p.* FROM users u JOIN profiles p ON p.user_id = u.id
     WHERE u.id <> $1 AND u.status = 'active' AND p.buddy_opt_in
       AND NOT EXISTS (SELECT 1 FROM buddy_pairs bp WHERE bp.ended_at IS NULL AND (bp.user_a_id = u.id OR bp.user_b_id = u.id))`, [userId])
  return rows
}

export async function listPendingParticipants (userId) {
  const { rows } = await query(
    "SELECT from_user_id, to_user_id FROM buddy_requests WHERE status = 'pending' AND (from_user_id = $1 OR to_user_id = $1)", [userId])
  return rows
}

export async function listPendingRequests (userId) {
  const { rows } = await query(
    `SELECT r.*, f.display_name AS from_name, t.display_name AS to_name
     FROM buddy_requests r JOIN users f ON f.id = r.from_user_id JOIN users t ON t.id = r.to_user_id
     WHERE r.status = 'pending' AND (r.from_user_id = $1 OR r.to_user_id = $1) ORDER BY r.created_at DESC`, [userId])
  return rows
}

export async function isEligibleCandidate (userId) {
  const { rowCount } = await query(
    "SELECT u.id FROM users u JOIN profiles p ON p.user_id = u.id WHERE u.id = $1 AND u.status = 'active' AND p.buddy_opt_in", [userId])
  return rowCount > 0
}

export async function hasPendingRequest (fromUserId, toUserId) {
  const { rowCount } = await query(
    `SELECT id FROM buddy_requests WHERE status = 'pending'
     AND ((from_user_id = $1 AND to_user_id = $2) OR (from_user_id = $2 AND to_user_id = $1))`, [fromUserId, toUserId])
  return rowCount > 0
}

export async function insertRequest (fromUserId, toUserId) {
  const { rows } = await query('INSERT INTO buddy_requests (from_user_id, to_user_id) VALUES ($1, $2) RETURNING *', [fromUserId, toUserId])
  return rows[0]
}

export function acceptPendingRequest (id, recipientId) {
  return transaction(async (client) => {
    const { rows: [request] } = await client.query(
      'SELECT * FROM buddy_requests WHERE id = $1 AND to_user_id = $2 FOR UPDATE', [id, recipientId])
    if (!request) return { outcome: 'missing' }
    if (request.status !== 'pending') return { outcome: 'answered' }

    const participants = [request.from_user_id, request.to_user_id]
    const busy = await client.query(
      'SELECT 1 FROM buddy_pairs WHERE ended_at IS NULL AND (user_a_id = ANY($1) OR user_b_id = ANY($1))', [participants])
    if (busy.rowCount) return { outcome: 'busy' }

    await client.query("UPDATE buddy_requests SET status = 'accepted', answered_at = now() WHERE id = $1", [id])
    await client.query(
      `UPDATE buddy_requests SET status = 'cancelled', answered_at = now() WHERE status = 'pending' AND id <> $1
       AND (from_user_id = ANY($2) OR to_user_id = ANY($2))`, [id, participants])
    const { rows: [pair] } = await client.query(
      'INSERT INTO buddy_pairs (user_a_id, user_b_id) VALUES ($1, $2) RETURNING *', participants)
    return { outcome: 'accepted', pair }
  })
}

export async function declinePendingRequest (id, recipientId) {
  const { rowCount } = await query(
    "UPDATE buddy_requests SET status = 'declined', answered_at = now() WHERE id = $1 AND to_user_id = $2 AND status = 'pending'",
    [id, recipientId])
  return rowCount > 0
}

export async function cancelPendingRequest (id, senderId) {
  const { rowCount } = await query(
    "UPDATE buddy_requests SET status = 'cancelled', answered_at = now() WHERE id = $1 AND from_user_id = $2 AND status = 'pending'",
    [id, senderId])
  return rowCount > 0
}

export async function findActivePair (userId) {
  const { rows } = await query(
    'SELECT * FROM buddy_pairs WHERE ended_at IS NULL AND (user_a_id = $1 OR user_b_id = $1) LIMIT 1', [userId])
  return rows[0] ?? null
}

export async function endPair (id) {
  await query('UPDATE buddy_pairs SET ended_at = now() WHERE id = $1', [id])
}

export async function findStreakProfile (userId) {
  const { rows } = await query(
    'SELECT u.timezone, p.training_days FROM users u LEFT JOIN profiles p ON p.user_id = u.id WHERE u.id = $1', [userId])
  return rows[0]
}

export async function findBuddyProfile (userId) {
  const { rows } = await query(
    'SELECT u.id, u.display_name, p.goal, p.experience FROM users u LEFT JOIN profiles p ON p.user_id = u.id WHERE u.id = $1', [userId])
  return rows[0]
}

export async function listSharedWorkouts (buddyId, since) {
  const { rows } = await query(
    `SELECT w.id, w.name, w.started_at, w.finished_at,
       (SELECT count(*)::int FROM sets s JOIN workout_exercises we ON we.id = s.workout_exercise_id WHERE we.workout_id = w.id) AS set_count,
       (SELECT COALESCE(sum(s.reps * s.weight_kg), 0) FROM sets s JOIN workout_exercises we ON we.id = s.workout_exercise_id WHERE we.workout_id = w.id) AS volume,
       (SELECT array_agg(e.name ORDER BY we.position) FROM workout_exercises we JOIN exercises e ON e.id = we.exercise_id WHERE we.workout_id = w.id) AS exercise_names
     FROM workouts w WHERE w.user_id = $1 AND w.shared AND w.finished_at IS NOT NULL AND w.finished_at >= $2
     ORDER BY w.finished_at DESC LIMIT 20`, [buddyId, since])
  return rows
}

export async function findSharedWorkout (workoutId, buddyId, since) {
  const { rows } = await query(
    'SELECT w.* FROM workouts w WHERE w.id = $1 AND w.user_id = $2 AND w.shared AND w.finished_at IS NOT NULL AND w.finished_at >= $3',
    [workoutId, buddyId, since])
  return rows[0]
}

export async function listWorkoutSets (workoutId) {
  const { rows } = await query(
    `SELECT e.name, e.name_fr, e.muscle_group, s.reps, s.weight_kg, we.id AS entry FROM workout_exercises we JOIN exercises e ON e.id = we.exercise_id
     JOIN sets s ON s.workout_exercise_id = we.id WHERE we.workout_id = $1 ORDER BY we.position, we.id, s.id`, [workoutId])
  return rows
}
