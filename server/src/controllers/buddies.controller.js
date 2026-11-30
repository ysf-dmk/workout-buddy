import { HttpError, idParam, notFound, parse } from '../lib/http.js'
import { compatibility } from '../lib/matching.js'
import { computeStreak } from '../lib/streak.js'
import { localDate } from '../lib/time.js'
import * as Buddy from '../models/buddy.model.js'
import { findByUserId } from '../models/profile.model.js'
import { activePair } from '../services/buddy.js'
import { trainedDates } from '../services/history.js'
import { notify } from '../services/notify.js'
import { buddyRequestSchema } from '../validators/buddies.js'

async function myProfile (userId) {
  const profile = await findByUserId(userId)
  if (!profile) throw new HttpError(409, 'Set up your training profile first')
  return profile
}

export async function getCandidates (req, res, next) {
  try {
    const userId = req.user.id
    const me = await myProfile(userId)
    if (!me.buddy_opt_in) throw new HttpError(409, 'Turn on buddy matching in your profile to see candidates')
    const users = await Buddy.listCandidates(userId)
    const pending = await Buddy.listPendingParticipants(userId)
    const requested = new Set(pending.map((r) => r.from_user_id === userId ? r.to_user_id : r.from_user_id))
    const candidates = users.map((u) => ({
      userId: u.id,
      displayName: u.display_name,
      goal: u.goal,
      experience: u.experience,
      requestPending: requested.has(u.id),
      ...compatibility(me, u)
    }))
    candidates.sort((a, b) => b.score - a.score || a.userId - b.userId)
    res.json(candidates.slice(0, 20))
  } catch (err) {
    next(err)
  }
}

export async function getRequests (req, res, next) {
  try {
    const userId = req.user.id
    const rows = await Buddy.listPendingRequests(userId)
    const map = (r) => ({ id: r.id, fromUserId: r.from_user_id, fromName: r.from_name, toUserId: r.to_user_id, toName: r.to_name, createdAt: r.created_at })
    res.json({
      incoming: rows.filter((r) => r.to_user_id === userId).map(map),
      outgoing: rows.filter((r) => r.from_user_id === userId).map(map)
    })
  } catch (err) {
    next(err)
  }
}

export async function createRequest (req, res, next) {
  try {
    const { toUserId } = parse(buddyRequestSchema, req.body)
    const fromUserId = req.user.id
    if (toUserId === fromUserId) throw new HttpError(400, 'You cannot send a request to yourself')
    const me = await myProfile(fromUserId)
    if (!me.buddy_opt_in) throw new HttpError(409, 'Turn on buddy matching in your profile first')
    if (await activePair(fromUserId)) throw new HttpError(409, 'You already have a buddy')
    if (!await Buddy.isEligibleCandidate(toUserId)) throw notFound('Candidate')
    if (await activePair(toUserId)) throw new HttpError(409, 'This person already has a buddy')
    if (await Buddy.hasPendingRequest(fromUserId, toUserId)) {
      throw new HttpError(409, 'A request between you two is already pending')
    }
    const request = await Buddy.insertRequest(fromUserId, toUserId)
    await notify(toUserId, 'buddy_request', { requestId: request.id, fromName: req.user.display_name }, { dedupeKey: `buddy_request:${request.id}` })
    res.status(201).json({ id: request.id, fromUserId, toUserId, status: 'pending', createdAt: request.created_at })
  } catch (err) {
    next(err)
  }
}

export async function acceptRequest (req, res, next) {
  try {
    const { outcome, pair } = await Buddy.acceptPendingRequest(idParam(req.params.id), req.user.id)
    if (outcome === 'missing') throw notFound('Request')
    if (outcome === 'answered') throw new HttpError(409, 'This request was already answered')
    if (outcome === 'busy') throw new HttpError(409, 'One of you already has a buddy')
    await notify(pair.user_a_id, 'buddy_accepted', { buddyName: req.user.display_name }, { dedupeKey: `buddy_accepted:${pair.id}` })
    res.json({ pairId: pair.id, buddyId: pair.user_a_id, createdAt: pair.created_at })
  } catch (err) {
    next(err)
  }
}

export async function declineRequest (req, res, next) {
  try {
    if (!await Buddy.declinePendingRequest(idParam(req.params.id), req.user.id)) throw notFound('Request')
    res.status(204).end()
  } catch (err) {
    next(err)
  }
}

export async function cancelRequest (req, res, next) {
  try {
    if (!await Buddy.cancelPendingRequest(idParam(req.params.id), req.user.id)) throw notFound('Request')
    res.status(204).end()
  } catch (err) {
    next(err)
  }
}

async function streakOf (userId) {
  const { timezone, training_days: trainingDays } = await Buddy.findStreakProfile(userId)
  return computeStreak(await trainedDates(userId, timezone), trainingDays || [], localDate(new Date(), timezone))
}

async function requirePair (userId) {
  const pair = await activePair(userId)
  if (!pair) throw notFound('Buddy')
  return pair
}

export async function getCurrentPair (req, res, next) {
  try {
    const pair = await requirePair(req.user.id)
    const buddy = await Buddy.findBuddyProfile(pair.buddyId)
    const shared = await Buddy.listSharedWorkouts(pair.buddyId, pair.created_at)
    res.json({
      pairId: pair.id,
      since: pair.created_at,
      buddy: { userId: buddy.id, displayName: buddy.display_name, goal: buddy.goal, experience: buddy.experience, streak: await streakOf(buddy.id) },
      myStreak: await streakOf(req.user.id),
      sharedWorkouts: shared.map((w) => ({
        id: w.id, name: w.name, startedAt: w.started_at, finishedAt: w.finished_at, setCount: w.set_count, volumeKg: Number(w.volume), exerciseNames: w.exercise_names || []
      }))
    })
  } catch (err) {
    next(err)
  }
}

export async function getSharedWorkout (req, res, next) {
  try {
    const pair = await requirePair(req.user.id)
    const workoutId = idParam(req.params.workoutId)
    const workout = await Buddy.findSharedWorkout(workoutId, pair.buddyId, pair.created_at)
    if (!workout) throw notFound('Workout')
    const rows = await Buddy.listWorkoutSets(workoutId)
    const exercises = []
    for (const row of rows) {
      let exercise = exercises[exercises.length - 1]
      if (!exercise || exercise.entry !== row.entry) {
        exercise = { entry: row.entry, name: row.name, nameFr: row.name_fr, muscleGroup: row.muscle_group, sets: [] }
        exercises.push(exercise)
      }
      exercise.sets.push({ reps: row.reps, weightKg: row.weight_kg })
    }
    res.json({ id: workout.id, name: workout.name, startedAt: workout.started_at, finishedAt: workout.finished_at, exercises: exercises.map(({ entry, ...rest }) => rest) })
  } catch (err) {
    next(err)
  }
}

export async function endCurrentPair (req, res, next) {
  try {
    const pair = await requirePair(req.user.id)
    await Buddy.endPair(pair.id)
    res.status(204).end()
  } catch (err) {
    next(err)
  }
}
