import { notFound, parse } from '../lib/http.js'
import { profileOut } from '../lib/serialize.js'
import User from '../models/user.model.js'
import { profileSchema } from '../validators/auth.js'

export async function getProfile (req, res, next) {
  try {
    const user = await User.findById(req.user.id).select('profile').lean()
    if (!user?.profile) throw notFound('Profile')
    res.json(profileOut(user.profile))
  } catch (err) {
    next(err)
  }
}

export async function saveProfile (req, res, next) {
  try {
    const p = parse(profileSchema, req.body)
    const profile = { ...p, calorieTarget: p.calorieTarget ?? null, updatedAt: new Date() }
    const before = await User.findByIdAndUpdate(req.user.id, { $set: { profile } }, { returnDocument: 'before', runValidators: true }).select('profile').lean()
    res.status(before?.profile ? 200 : 201).json(profileOut(profile))
  } catch (err) {
    next(err)
  }
}
