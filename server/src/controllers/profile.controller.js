import { notFound, parse } from '../lib/http.js'
import { profileOut } from '../lib/serialize.js'
import * as Profile from '../models/profile.model.js'
import { profileSchema } from '../validators/profile.js'

export async function getProfile (req, res, next) {
  try {
    const profile = await Profile.findByUserId(req.user.id)
    if (!profile) throw notFound('Profile')
    res.json(profileOut(profile))
  } catch (err) {
    next(err)
  }
}

export async function saveProfile (req, res, next) {
  try {
    const { profile, created } = await Profile.upsertProfile(req.user.id, parse(profileSchema, req.body))
    res.status(created ? 201 : 200).json(profileOut(profile))
  } catch (err) {
    next(err)
  }
}
