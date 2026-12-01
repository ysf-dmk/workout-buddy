import { HttpError, idParam, notFound, parse } from '../lib/http.js'
import { profileOut, publicUser } from '../lib/serialize.js'
import * as admin from '../models/admin.model.js'
import { adminSearchSchema, searchPattern } from '../validators/admin.js'

export async function stats (_req, res, next) {
  try {
    const s = await admin.getStats()
    res.json({ users: s.users, suspended: s.suspended, workouts: s.workouts, workoutsThisWeek: s.workouts_week, exercises: s.exercises, activePairs: s.active_pairs })
  } catch (err) { next(err) }
}

export async function users (req, res, next) {
  try {
    const { q } = parse(adminSearchSchema, req.query)
    res.json((await admin.listUsers(searchPattern(q))).map((u) => ({ ...publicUser(u), workoutCount: u.workout_count })))
  } catch (err) { next(err) }
}

export async function user (req, res, next) {
  try {
    const { user, profile, stats } = await admin.getUserDetails(idParam(req.params.id))
    res.json({ user: publicUser(user), profile: profileOut(profile) || null, stats: { workouts: stats.workouts, lastWorkout: stats.last_workout, meals: stats.meals } })
  } catch (err) { next(err) }
}

async function changeStatus (req, res, next, status) {
  try {
    const id = idParam(req.params.id)
    if (id === req.user.id) throw new HttpError(400, 'You cannot change the status of your own account')
    res.json(publicUser(await admin.setUserStatus(id, status)))
  } catch (err) { next(err) }
}

export const suspend = (req, res, next) => changeStatus(req, res, next, 'suspended')
export const reactivate = (req, res, next) => changeStatus(req, res, next, 'active')

export async function remove (req, res, next) {
  try {
    const id = idParam(req.params.id)
    if (id === req.user.id) throw new HttpError(400, 'You cannot delete your own account here')
    if (!await admin.deleteUser(id)) throw notFound('User')
    res.status(204).end()
  } catch (err) { next(err) }
}
