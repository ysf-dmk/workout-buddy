import { Router } from 'express'
import { query } from '../db/pool.js'
import { idParam, notFound } from '../lib/http.js'
import { personalRecord, plateauState, sessionStats } from '../lib/progression.js'
import { computeStreak, isPlannedDay, nextPlannedDay } from '../lib/streak.js'
import { localDate } from '../lib/time.js'
import { requireAuth } from '../middleware/auth.js'
import { exerciseSessions, trainedDates } from '../services/history.js'

const router = Router()
router.use('/api/progress', requireAuth)

async function trainedExercises (userId) {
  const { rows } = await query(
    `SELECT e.id, e.name, e.name_fr, e.muscle_group, max(w.finished_at) AS last_done, count(DISTINCT w.id)::int AS sessions
     FROM workouts w JOIN workout_exercises we ON we.workout_id = w.id JOIN exercises e ON e.id = we.exercise_id
     WHERE w.user_id = $1 AND w.finished_at IS NOT NULL
     GROUP BY e.id ORDER BY max(w.finished_at) DESC`, [userId])
  return rows
}

const recordOut = (r) => r && { weightKg: r.weight, reps: r.reps, estimatedOneRepMaxKg: r.bestE1rm, date: r.date, workoutId: r.workoutId }

router.get('/api/progress/exercises', async (req, res) => {
  const exercises = await trainedExercises(req.user.id)
  const out = []
  for (const e of exercises) {
    const sessions = await exerciseSessions(req.user.id, e.id)
    out.push({
      exerciseId: e.id,
      name: e.name,
      nameFr: e.name_fr,
      muscleGroup: e.muscle_group,
      sessions: e.sessions,
      lastDone: e.last_done,
      record: recordOut(personalRecord(sessions)),
      plateau: plateauState(sessions)
    })
  }
  res.json(out)
})

router.get('/api/progress/records', async (req, res) => {
  const exercises = await trainedExercises(req.user.id)
  const out = []
  for (const e of exercises) {
    const record = personalRecord(await exerciseSessions(req.user.id, e.id))
    if (record) out.push({ exerciseId: e.id, name: e.name, nameFr: e.name_fr, muscleGroup: e.muscle_group, ...recordOut(record) })
  }
  out.sort((a, b) => new Date(b.date) - new Date(a.date))
  res.json(out)
})

router.get('/api/progress/exercises/:exerciseId', async (req, res) => {
  const exerciseId = idParam(req.params.exerciseId)
  const { rows } = await query('SELECT id, name, name_fr, muscle_group FROM exercises WHERE id = $1', [exerciseId])
  if (!rows[0]) throw notFound('Exercise')
  const sessions = await exerciseSessions(req.user.id, exerciseId)
  const target = await query('SELECT * FROM targets WHERE user_id = $1 AND exercise_id = $2', [req.user.id, exerciseId])
  const t = target.rows[0]
  res.json({
    exerciseId,
    name: rows[0].name,
    nameFr: rows[0].name_fr,
    muscleGroup: rows[0].muscle_group,
    series: sessions.map((s) => {
      const stats = sessionStats(s.sets)
      return { workoutId: s.workoutId, date: s.date, topWeightKg: stats.topWeight, topReps: stats.topReps, volumeKg: stats.volume, estimatedOneRepMaxKg: stats.e1rm, sets: s.sets.length }
    }),
    record: recordOut(personalRecord(sessions)),
    plateau: plateauState(sessions),
    target: t ? { sets: t.target_sets, reps: t.target_reps, weightKg: t.target_weight_kg } : null
  })
})

router.get('/api/progress/summary', async (req, res) => {
  const tz = req.user.timezone
  const today = localDate(new Date(), tz)
  const [dates, profile, week] = await Promise.all([
    trainedDates(req.user.id, tz),
    query('SELECT training_days FROM profiles WHERE user_id = $1', [req.user.id]),
    query(
      `SELECT count(DISTINCT w.id)::int AS workouts, COALESCE(sum(s.reps * s.weight_kg), 0) AS volume
       FROM workouts w LEFT JOIN workout_exercises we ON we.workout_id = w.id LEFT JOIN sets s ON s.workout_exercise_id = we.id
       WHERE w.user_id = $1 AND w.finished_at > now() - interval '7 days'`, [req.user.id])
  ])
  const days = profile.rows[0]?.training_days || []
  const trainedToday = dates.includes(today)
  res.json({
    today,
    joined: localDate(new Date(req.user.created_at), tz),
    streak: computeStreak(dates, days, today),
    trainedToday,
    plannedToday: isPlannedDay(today, days),
    nextPlannedDay: nextPlannedDay(today, days, trainedToday),
    trainingDays: days,
    last7Days: { workouts: week.rows[0].workouts, volumeKg: Number(week.rows[0].volume) },
    recentDays: dates.filter((d) => d >= localDate(new Date(Date.now() - 27 * 86400000), tz))
  })
})

export default router
