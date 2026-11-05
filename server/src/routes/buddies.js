import { Router } from 'express'
import { z } from 'zod'
import { query, transaction } from '../db/pool.js'
import { HttpError, idParam, notFound, parse } from '../lib/http.js'
import { compatibility } from '../lib/matching.js'
import { computeStreak } from '../lib/streak.js'
import { localDate } from '../lib/time.js'
import { requireAuth } from '../middleware/auth.js'
import { activePair } from '../services/buddy.js'
import { trainedDates } from '../services/history.js'
import { notify } from '../services/notify.js'

const router = Router()
router.use('/api/buddies', requireAuth)

async function myProfile (userId) {
  const { rows } = await query('SELECT * FROM profiles WHERE user_id = $1', [userId])
  if (!rows[0]) throw new HttpError(409, 'Set up your training profile first')
  return rows[0]
}

router.get('/api/buddies/candidates', async (req, res) => {
  const me = await myProfile(req.user.id)
  if (!me.buddy_opt_in) throw new HttpError(409, 'Turn on buddy matching in your profile to see candidates')
  const { rows } = await query(
    `SELECT u.id, u.display_name, p.* FROM users u JOIN profiles p ON p.user_id = u.id
     WHERE u.id <> $1 AND u.status = 'active' AND p.buddy_opt_in
       AND NOT EXISTS (SELECT 1 FROM buddy_pairs bp WHERE bp.ended_at IS NULL AND (bp.user_a_id = u.id OR bp.user_b_id = u.id))`, [req.user.id])
  const pending = await query(
    'SELECT from_user_id, to_user_id FROM buddy_requests WHERE status = \'pending\' AND (from_user_id = $1 OR to_user_id = $1)', [req.user.id])
  const requested = new Set(pending.rows.map((r) => (r.from_user_id === req.user.id ? r.to_user_id : r.from_user_id)))
  const candidates = rows.map((u) => ({
    userId: u.id,
    displayName: u.display_name,
    goal: u.goal,
    experience: u.experience,
    requestPending: requested.has(u.id),
    ...compatibility(me, u)
  }))
  candidates.sort((a, b) => b.score - a.score || a.userId - b.userId)
  res.json(candidates.slice(0, 20))
})

router.get('/api/buddies/requests', async (req, res) => {
  const { rows } = await query(
    `SELECT r.*, f.display_name AS from_name, t.display_name AS to_name
     FROM buddy_requests r JOIN users f ON f.id = r.from_user_id JOIN users t ON t.id = r.to_user_id
     WHERE r.status = 'pending' AND (r.from_user_id = $1 OR r.to_user_id = $1) ORDER BY r.created_at DESC`, [req.user.id])
  const map = (r) => ({ id: r.id, fromUserId: r.from_user_id, fromName: r.from_name, toUserId: r.to_user_id, toName: r.to_name, createdAt: r.created_at })
  res.json({
    incoming: rows.filter((r) => r.to_user_id === req.user.id).map(map),
    outgoing: rows.filter((r) => r.from_user_id === req.user.id).map(map)
  })
})

router.post('/api/buddies/requests', async (req, res) => {
  const { toUserId } = parse(z.object({ toUserId: z.number().int().positive() }), req.body)
  if (toUserId === req.user.id) throw new HttpError(400, 'You cannot send a request to yourself')
  const me = await myProfile(req.user.id)
  if (!me.buddy_opt_in) throw new HttpError(409, 'Turn on buddy matching in your profile first')
  if (await activePair(req.user.id)) throw new HttpError(409, 'You already have a buddy')
  const target = await query(
    'SELECT u.id FROM users u JOIN profiles p ON p.user_id = u.id WHERE u.id = $1 AND u.status = \'active\' AND p.buddy_opt_in', [toUserId])
  if (!target.rows[0]) throw notFound('Candidate')
  if (await activePair(toUserId)) throw new HttpError(409, 'This person already has a buddy')
  const existing = await query(
    `SELECT id FROM buddy_requests WHERE status = 'pending'
     AND ((from_user_id = $1 AND to_user_id = $2) OR (from_user_id = $2 AND to_user_id = $1))`, [req.user.id, toUserId])
  if (existing.rows[0]) throw new HttpError(409, 'A request between you two is already pending')
  const { rows } = await query('INSERT INTO buddy_requests (from_user_id, to_user_id) VALUES ($1, $2) RETURNING *', [req.user.id, toUserId])
  await notify(toUserId, 'buddy_request', { requestId: rows[0].id, fromName: req.user.display_name }, { dedupeKey: `buddy_request:${rows[0].id}` })
  res.status(201).json({ id: rows[0].id, fromUserId: req.user.id, toUserId, status: 'pending', createdAt: rows[0].created_at })
})

router.post('/api/buddies/requests/:id/accept', async (req, res) => {
  const id = idParam(req.params.id)
  const pair = await transaction(async (client) => {
    const { rows } = await client.query('SELECT * FROM buddy_requests WHERE id = $1 AND to_user_id = $2 FOR UPDATE', [id, req.user.id])
    const r = rows[0]
    if (!r) throw notFound('Request')
    if (r.status !== 'pending') throw new HttpError(409, 'This request was already answered')
    const busy = await client.query(
      'SELECT 1 FROM buddy_pairs WHERE ended_at IS NULL AND (user_a_id = ANY($1) OR user_b_id = ANY($1))', [[r.from_user_id, r.to_user_id]])
    if (busy.rows[0]) throw new HttpError(409, 'One of you already has a buddy')
    await client.query('UPDATE buddy_requests SET status = \'accepted\', answered_at = now() WHERE id = $1', [id])
    await client.query(
      `UPDATE buddy_requests SET status = 'cancelled', answered_at = now() WHERE status = 'pending' AND id <> $1
       AND (from_user_id = ANY($2) OR to_user_id = ANY($2))`, [id, [r.from_user_id, r.to_user_id]])
    const p = await client.query('INSERT INTO buddy_pairs (user_a_id, user_b_id) VALUES ($1, $2) RETURNING *', [r.from_user_id, r.to_user_id])
    return p.rows[0]
  })
  await notify(pair.user_a_id, 'buddy_accepted', { buddyName: req.user.display_name }, { dedupeKey: `buddy_accepted:${pair.id}` })
  res.json({ pairId: pair.id, buddyId: pair.user_a_id, createdAt: pair.created_at })
})

router.post('/api/buddies/requests/:id/decline', async (req, res) => {
  const { rowCount } = await query(
    'UPDATE buddy_requests SET status = \'declined\', answered_at = now() WHERE id = $1 AND to_user_id = $2 AND status = \'pending\'',
    [idParam(req.params.id), req.user.id])
  if (!rowCount) throw notFound('Request')
  res.status(204).end()
})

router.delete('/api/buddies/requests/:id', async (req, res) => {
  const { rowCount } = await query(
    'UPDATE buddy_requests SET status = \'cancelled\', answered_at = now() WHERE id = $1 AND from_user_id = $2 AND status = \'pending\'',
    [idParam(req.params.id), req.user.id])
  if (!rowCount) throw notFound('Request')
  res.status(204).end()
})

async function streakOf (userId) {
  const { rows } = await query(
    'SELECT u.timezone, p.training_days FROM users u LEFT JOIN profiles p ON p.user_id = u.id WHERE u.id = $1', [userId])
  const tz = rows[0].timezone
  return computeStreak(await trainedDates(userId, tz), rows[0].training_days || [], localDate(new Date(), tz))
}

async function requirePair (userId) {
  const pair = await activePair(userId)
  if (!pair) throw notFound('Buddy')
  return pair
}

router.get('/api/buddies/current', async (req, res) => {
  const pair = await requirePair(req.user.id)
  const { rows } = await query(
    'SELECT u.id, u.display_name, p.goal, p.experience FROM users u LEFT JOIN profiles p ON p.user_id = u.id WHERE u.id = $1', [pair.buddyId])
  const b = rows[0]
  const shared = await query(
    `SELECT w.id, w.name, w.started_at, w.finished_at,
       (SELECT count(*)::int FROM sets s JOIN workout_exercises we ON we.id = s.workout_exercise_id WHERE we.workout_id = w.id) AS set_count,
       (SELECT COALESCE(sum(s.reps * s.weight_kg), 0) FROM sets s JOIN workout_exercises we ON we.id = s.workout_exercise_id WHERE we.workout_id = w.id) AS volume,
       (SELECT array_agg(e.name ORDER BY we.position) FROM workout_exercises we JOIN exercises e ON e.id = we.exercise_id WHERE we.workout_id = w.id) AS exercise_names
     FROM workouts w WHERE w.user_id = $1 AND w.shared AND w.finished_at IS NOT NULL AND w.finished_at >= $2
     ORDER BY w.finished_at DESC LIMIT 20`, [pair.buddyId, pair.created_at])
  res.json({
    pairId: pair.id,
    since: pair.created_at,
    buddy: { userId: b.id, displayName: b.display_name, goal: b.goal, experience: b.experience, streak: await streakOf(b.id) },
    myStreak: await streakOf(req.user.id),
    sharedWorkouts: shared.rows.map((w) => ({
      id: w.id, name: w.name, startedAt: w.started_at, finishedAt: w.finished_at, setCount: w.set_count, volumeKg: Number(w.volume), exerciseNames: w.exercise_names || []
    }))
  })
})

router.get('/api/buddies/current/workouts/:workoutId', async (req, res) => {
  const pair = await requirePair(req.user.id)
  const workoutId = idParam(req.params.workoutId)
  const { rows } = await query(
    'SELECT w.* FROM workouts w WHERE w.id = $1 AND w.user_id = $2 AND w.shared AND w.finished_at IS NOT NULL AND w.finished_at >= $3',
    [workoutId, pair.buddyId, pair.created_at])
  if (!rows[0]) throw notFound('Workout')
  const detail = await query(
    `SELECT e.name, e.name_fr, e.muscle_group, s.reps, s.weight_kg, we.id AS entry FROM workout_exercises we JOIN exercises e ON e.id = we.exercise_id
     JOIN sets s ON s.workout_exercise_id = we.id WHERE we.workout_id = $1 ORDER BY we.position, we.id, s.id`, [workoutId])
  const exercises = []
  for (const r of detail.rows) {
    let e = exercises[exercises.length - 1]
    if (!e || e.entry !== r.entry) { e = { entry: r.entry, name: r.name, nameFr: r.name_fr, muscleGroup: r.muscle_group, sets: [] }; exercises.push(e) }
    e.sets.push({ reps: r.reps, weightKg: r.weight_kg })
  }
  res.json({ id: rows[0].id, name: rows[0].name, startedAt: rows[0].started_at, finishedAt: rows[0].finished_at, exercises: exercises.map(({ entry, ...rest }) => rest) })
})

router.delete('/api/buddies/current', async (req, res) => {
  const pair = await requirePair(req.user.id)
  await query('UPDATE buddy_pairs SET ended_at = now() WHERE id = $1', [pair.id])
  res.status(204).end()
})

export default router
