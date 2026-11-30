import { idParam, notFound, parse } from '../lib/http.js'
import { copyName, itemsFromSetCounts } from '../lib/templates.js'
import * as Template from '../models/template.model.js'
import { fromWorkoutSchema, templateSchema, templateUpdateSchema } from '../validators/template.js'

async function requireExercises (items = []) {
  if (!(await Template.allExercisesActive(items.map((i) => i.exerciseId)))) throw notFound('Exercise')
}

async function requireTemplate (req) {
  const template = await Template.findForUser(req.user.id, idParam(req.params.id))
  if (!template) throw notFound('Template')
  return template
}

export async function listTemplates (req, res, next) {
  try {
    res.json(await Template.listForUser(req.user.id))
  } catch (err) {
    next(err)
  }
}

export async function getTemplate (req, res, next) {
  try {
    res.json(await requireTemplate(req))
  } catch (err) {
    next(err)
  }
}

export async function createTemplate (req, res, next) {
  try {
    const data = parse(templateSchema, req.body)
    await requireExercises(data.exercises)
    res.status(201).json(await Template.createTemplate(req.user.id, data))
  } catch (err) {
    next(err)
  }
}

export async function createFromWorkout (req, res, next) {
  try {
    const { name } = parse(fromWorkoutSchema, req.body)
    const counts = await Template.workoutSetCounts(req.user.id, idParam(req.params.workoutId))
    if (!counts) throw notFound('Workout')
    const data = parse(templateSchema, { name, exercises: itemsFromSetCounts(counts) })
    res.status(201).json(await Template.createTemplate(req.user.id, data))
  } catch (err) {
    next(err)
  }
}

export async function updateTemplate (req, res, next) {
  try {
    const id = idParam(req.params.id)
    const data = parse(templateUpdateSchema, req.body)
    await requireExercises(data.exercises)
    const template = await Template.updateTemplate(req.user.id, id, data)
    if (!template) throw notFound('Template')
    res.json(template)
  } catch (err) {
    next(err)
  }
}

export async function duplicateTemplate (req, res, next) {
  try {
    const source = await requireTemplate(req)
    res.status(201).json(await Template.duplicateTemplate(req.user.id, source, copyName(source.name)))
  } catch (err) {
    next(err)
  }
}

export async function deleteTemplate (req, res, next) {
  try {
    if (!(await Template.deleteTemplate(req.user.id, idParam(req.params.id)))) throw notFound('Template')
    res.status(204).end()
  } catch (err) {
    next(err)
  }
}
