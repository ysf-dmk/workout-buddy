import { HttpError, idParam, notFound, parse } from '../lib/http.js'
import { exerciseOut } from '../lib/serialize.js'
import { archiveExercise, findExercise, hasActiveExerciseName, insertExercise, listExercises, updateActiveExercise } from '../models/exercise.model.js'
import { EQUIPMENT, MUSCLE_GROUPS, exerciseSchema, exerciseUpdateSchema } from '../validators/exercises.js'

export async function getExercises (req, res, next) {
  try {
    res.json((await listExercises(req.query)).map(exerciseOut))
  } catch (err) {
    next(err)
  }
}

export function getExerciseFilters (_req, res) {
  res.json({ muscleGroups: MUSCLE_GROUPS, equipment: EQUIPMENT })
}

export async function getExercise (req, res, next) {
  try {
    const exercise = await findExercise(idParam(req.params.id))
    if (!exercise || (exercise.archived && req.user.role !== 'admin')) throw notFound('Exercise')
    res.json(exerciseOut(exercise))
  } catch (err) {
    next(err)
  }
}

export async function createExercise (req, res, next) {
  try {
    const exercise = parse(exerciseSchema, req.body)
    if (await hasActiveExerciseName(exercise.name)) {
      throw new HttpError(409, 'An exercise with this name already exists')
    }
    res.status(201).json(exerciseOut(await insertExercise(exercise)))
  } catch (err) {
    next(err)
  }
}

export async function editExercise (req, res, next) {
  try {
    const exercise = parse(exerciseUpdateSchema, req.body)
    const id = idParam(req.params.id)
    if (!await findExercise(id, { activeOnly: true })) throw notFound('Exercise')
    if (exercise.name !== undefined && await hasActiveExerciseName(exercise.name, id)) {
      throw new HttpError(409, 'An exercise with this name already exists')
    }
    const updated = await updateActiveExercise(id, exercise)
    if (!updated) throw notFound('Exercise')
    res.json(exerciseOut(updated))
  } catch (err) {
    next(err)
  }
}

export async function deleteExercise (req, res, next) {
  try {
    if (!await archiveExercise(idParam(req.params.id))) throw notFound('Exercise')
    res.status(204).end()
  } catch (err) {
    next(err)
  }
}
