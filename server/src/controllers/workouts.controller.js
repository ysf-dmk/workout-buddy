import { HttpError, idParam, notFound, parse } from '../lib/http.js'
import * as model from '../models/workouts.model.js'
import {
  assertOpenWorkout,
  finishWorkout,
  loadWorkout
} from '../services/workouts.js'
import {
  workoutSchema,
  workoutUpdateSchema,
  workoutExerciseSchema,
  setSchema,
  setUpdateSchema,
  finishWorkoutSchema,
  isValidDate
} from '../validators/workouts.js'

export async function getWorkouts (req, res, next) {
  try {
    const limit = Math.min(Number(req.query.limit) || 50, 200)
    const offset = Math.max(Number(req.query.offset) || 0, 0)
    const { from, to } = req.query

    if ((from && !isValidDate(from)) || (to && !isValidDate(to))) {
      throw new HttpError(400, 'Invalid date format. Use YYYY-MM-DD')
    }

    if (from && to && from > to) {
      throw new HttpError(400, 'The from date must be before or equal to the to date')
    }

    const rows = await model.listWorkouts(
      req.user.id, from, to, limit, offset
    )

    res.json(rows.map((w) => ({
      id: w.id,
      name: w.name,
      startedAt: w.started_at,
      finishedAt: w.finished_at,
      shared: w.shared,
      exerciseCount: w.exercise_count,
      setCount: w.set_count,
      volumeKg: Number(w.volume),
      exerciseNames: w.exercise_names || [],
      durationMin: Math.max(1, Math.round(
        (new Date(w.finished_at) - new Date(w.started_at)) / 60000
      ))
    })))
  } catch (err) {
    next(err)
  }
}

export async function getActiveWorkout (req, res, next) {
  try {
    const workout = await model.findActiveWorkout(req.user.id)

    if (!workout) throw notFound('Active workout')

    res.json(await loadWorkout(workout.id, req.user.id))
  } catch (err) {
    next(err)
  }
}

export async function getWorkout (req, res, next) {
  try {
    res.json(await loadWorkout(
      idParam(req.params.id), req.user.id
    ))
  } catch (err) {
    next(err)
  }
}

export async function createWorkout (req, res, next) {
  try {
    const data = parse(workoutSchema, req.body)
    const id = await model.createWorkout(req.user.id, data)

    res.status(201).json(await loadWorkout(id, req.user.id))
  } catch (err) {
    next(err)
  }
}

export async function updateWorkout (req, res, next) {
  try {
    const data = parse(workoutUpdateSchema, req.body)
    const id = idParam(req.params.id)

    if (!await model.updateWorkout(id, req.user.id, data)) {
      throw notFound('Workout')
    }

    res.json(await loadWorkout(id, req.user.id))
  } catch (err) {
    next(err)
  }
}

export async function deleteWorkout (req, res, next) {
  try {
    const id = idParam(req.params.id)

    if (!await model.deleteWorkout(id, req.user.id)) {
      throw notFound('Workout')
    }

    res.status(204).end()
  } catch (err) {
    next(err)
  }
}

export async function addExercise (req, res, next) {
  try {
    const id = idParam(req.params.id)
    const { exerciseId } = parse(workoutExerciseSchema, req.body)

    await assertOpenWorkout(id, req.user.id)

    if (!await model.findAvailableExercise(exerciseId)) {
      throw notFound('Exercise')
    }

    await model.addWorkoutExercise(id, exerciseId)

    res.status(201).json(await loadWorkout(id, req.user.id))
  } catch (err) {
    next(err)
  }
}

export async function deleteExercise (req, res, next) {
  try {
    const id = idParam(req.params.id)

    await assertOpenWorkout(id, req.user.id)

    if (!await model.deleteWorkoutExercise(
      idParam(req.params.entryId), id
    )) {
      throw notFound('Exercise entry')
    }

    res.status(204).end()
  } catch (err) {
    next(err)
  }
}

export async function createSet (req, res, next) {
  try {
    const id = idParam(req.params.id)
    const data = parse(setSchema, req.body)

    await assertOpenWorkout(id, req.user.id)

    const entry = await model.findWorkoutExercise(
      idParam(req.params.entryId), id
    )

    if (!entry) throw notFound('Exercise entry')

    const set = await model.createSet(entry.id, data)

    res.status(201).json({
      id: set.id,
      reps: set.reps,
      weightKg: set.weight_kg
    })
  } catch (err) {
    next(err)
  }
}

export async function updateSet (req, res, next) {
  try {
    const id = idParam(req.params.id)
    const setId = idParam(req.params.setId)
    const data = parse(setUpdateSchema, req.body)

    await assertOpenWorkout(id, req.user.id)

    if (!await model.findOwnedSet(id, setId)) {
      throw notFound('Set')
    }

    const set = await model.updateSet(setId, data)

    res.json({
      id: set.id,
      reps: set.reps,
      weightKg: set.weight_kg
    })
  } catch (err) {
    next(err)
  }
}

export async function deleteSet (req, res, next) {
  try {
    const id = idParam(req.params.id)
    const setId = idParam(req.params.setId)

    await assertOpenWorkout(id, req.user.id)

    if (!await model.findOwnedSet(id, setId)) {
      throw notFound('Set')
    }

    await model.deleteSet(setId)

    res.status(204).end()
  } catch (err) {
    next(err)
  }
}

export async function completeWorkout (req, res, next) {
  try {
    const { shared } = parse(finishWorkoutSchema, req.body)

    res.json(await finishWorkout(
      req.user.id, idParam(req.params.id), shared
    ))
  } catch (err) {
    next(err)
  }
}
