import { transaction } from '../db/pool.js'
import { HttpError, notFound } from '../lib/http.js'
import {
  initialTarget,
  isImprovement,
  nextTarget,
  personalRecord,
  sessionStats,
  shouldSuggest
} from '../lib/progression.js'
import * as model from '../models/workouts.model.js'
import { exerciseSessions } from './history.js'
import { notify } from './notify.js'
import { activePair } from './buddy.js'

function outgrew (achieved, target) {
  if (achieved.sets < target.sets) return false
  if (achieved.weight > target.weight) {
    return achieved.reps >= target.reps
  }
  return achieved.weight === target.weight &&
    target.weight === 0 &&
    achieved.reps > target.reps
}

export async function loadWorkout (workoutId, userId, { forViewer = false } = {}) {
  const w = await model.findWorkout(workoutId, userId)

  if (!w) throw notFound('Workout')

  const ex = await model.getWorkoutExercises(workoutId)
  const sets = await model.getWorkoutSets(workoutId)

  let targets = []
  let last = []

  if (!forViewer && !w.finished_at) {
    targets = await model.getTargets(userId)
    last = await model.getPreviousWorkouts(userId, workoutId)
  }

  const lastSets = {}

  for (const l of last) {
    const rows = await model.getPreviousSets(
      l.workout_id, l.exercise_id
    )

    lastSets[l.exercise_id] = rows.map((s) => ({
      reps: s.reps,
      weightKg: s.weight_kg
    }))
  }

  const targetBy = Object.fromEntries(
    targets.map((t) => [
      t.exercise_id,
      {
        sets: t.target_sets,
        reps: t.target_reps,
        weightKg: t.target_weight_kg
      }
    ])
  )

  const exercises = ex.map((e) => ({
    id: e.id,
    exerciseId: e.exercise_id,
    name: e.name,
    nameFr: e.name_fr,
    muscleGroup: e.muscle_group,
    equipment: e.equipment,
    position: e.position,
    sets: sets
      .filter((s) => s.workout_exercise_id === e.id)
      .map((s) => ({
        id: s.id,
        reps: s.reps,
        weightKg: s.weight_kg
      })),
    ...(!forViewer && !w.finished_at && {
      target: targetBy[e.exercise_id] || null,
      lastTime: lastSets[e.exercise_id] || null
    })
  }))

  return {
    ...workoutSummary(w, exercises),
    exercises
  }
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
    volumeKg: allSets.reduce(
      (sum, s) => sum + s.reps * s.weightKg, 0
    ),
    durationMin: w.finished_at
      ? Math.max(1, Math.round(
        (new Date(w.finished_at) -
          new Date(w.started_at)) / 60000
      ))
      : null
  }
}

export async function assertOpenWorkout (workoutId, userId, client) {
  const workout = await model.findWorkout(
    workoutId, userId, client
  )

  if (!workout) throw notFound('Workout')

  if (workout.finished_at) {
    throw new HttpError(409, 'This workout is already finished')
  }

  return workout
}

export async function finishWorkout (userId, workoutId, shared) {
  const result = await transaction(async (client) => {
    const workout = await assertOpenWorkout(
      workoutId, userId, client
    )

    const exRows = await model.getCompletedExercises(
      client, workoutId
    )

    if (!exRows.length) {
      throw new HttpError(400, 'Log at least one set before finishing')
    }

    const previous = {}

    for (const e of exRows) {
      previous[e.exercise_id] = personalRecord(
        await exerciseSessions(
          userId, e.exercise_id, { client }
        )
      )
    }

    await model.removeEmptyExercises(client, workoutId)

    const finished = await model.markWorkoutFinished(
      client, workoutId, shared
    )

    const newRecords = []
    const suggestions = []

    for (const e of exRows) {
      const sessions = await exerciseSessions(
        userId, e.exercise_id, { client }
      )

      const current = sessions[sessions.length - 1]
      const stats = sessionStats(current.sets)
      const before = previous[e.exercise_id]

      if (before && isImprovement(stats, {
        topWeight: before.weight,
        topReps: before.reps
      })) {
        newRecords.push({
          exerciseId: e.exercise_id,
          name: e.name,
          nameFr: e.name_fr,
          weightKg: stats.topWeight,
          reps: stats.topReps,
          previous: {
            weightKg: before.weight,
            reps: before.reps
          }
        })
      }

      const t = await model.findTarget(
        client, userId, e.exercise_id
      )

      if (!t) {
        const init = initialTarget(current.sets)

        await model.createTarget(
          client, userId, e.exercise_id, init
        )

        continue
      }

      const target = {
        sets: t.target_sets,
        reps: t.target_reps,
        weight: t.target_weight_kg
      }

      const achieved = initialTarget(current.sets)

      if (outgrew(achieved, target)) {
        await model.updateTarget(
          client, userId, e.exercise_id,
          {
            sets: Math.max(achieved.sets, target.sets),
            reps: achieved.reps,
            weight: achieved.weight
          }
        )

        await model.acceptPendingSuggestions(
          client, userId, e.exercise_id
        )

        continue
      }

      const state = await model.getSuggestionState(
        client, userId, e.exercise_id
      )

      if (state.pending) continue

      const since = [t.updated_at, state.last]
        .filter(Boolean)
        .sort((a, b) => b - a)[0]

      const recent = sessions.filter((s) => s.date > since)

      if (shouldSuggest(recent, target)) {
        const next = nextTarget(target)

        const ins = await model.insertSuggestion(
          client, userId, e.exercise_id, next, workoutId
        )

        suggestions.push({
          id: ins.id,
          exerciseId: e.exercise_id,
          name: e.name,
          nameFr: e.name_fr,
          reps: next.reps,
          weightKg: next.weight
        })
      }
    }

    return {
      workout: finished,
      newRecords,
      suggestions,
      wasShared: finished.shared,
      name: workout.name
    }
  })

  if (result.wasShared) {
    const pair = await activePair(userId)

    if (pair) {
      const buddyName = await model.getUserDisplayName(userId)

      await notify(pair.buddyId, 'buddy_workout', {
        workoutId,
        buddyName,
        workoutName: result.name
      }, {
        dedupeKey: `buddy_workout:${workoutId}`
      })
    }
  }

  const detail = await loadWorkout(workoutId, userId)

  return {
    workout: detail,
    newRecords: result.newRecords,
    suggestions: result.suggestions
  }
}
