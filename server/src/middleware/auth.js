import jwt from 'jsonwebtoken'
import { config } from '../config.js'
import { HttpError, isObjectId } from '../lib/http.js'
import User from '../models/user.model.js'

export function signToken (user) {
  return jwt.sign({ sub: String(user.id ?? user._id), role: user.role }, config.jwtSecret, { expiresIn: config.jwtExpiresIn })
}

// What the rest of the API sees as `req.user`.
// `display_name` and `created_at` are legacy aliases for routes that are still on PostgreSQL;
// they are removed when those routes are migrated (SCRUM-68 cleanup).
export const sessionUser = (u) => ({
  id: String(u._id),
  email: u.email,
  displayName: u.displayName,
  display_name: u.displayName,
  role: u.role,
  status: u.status,
  locale: u.locale,
  units: u.units,
  timezone: u.timezone,
  createdAt: u.createdAt,
  created_at: u.createdAt
})

export async function requireAuth (req, _res, next) {
  try {
    const header = req.get('authorization') || ''
    const token = header.startsWith('Bearer ') ? header.slice(7) : null
    if (!token) throw new HttpError(401, 'Authentication required')
    let payload
    try {
      payload = jwt.verify(token, config.jwtSecret)
    } catch {
      throw new HttpError(401, 'Session expired, please log in again')
    }
    const user = isObjectId(payload.sub) ? await User.findById(payload.sub).lean() : null
    if (!user) throw new HttpError(401, 'Session expired, please log in again')
    if (user.status === 'suspended') throw new HttpError(403, 'This account is suspended')
    req.user = sessionUser(user)
    next()
  } catch (err) {
    next(err)
  }
}

export function requireAdmin (req, _res, next) {
  if (req.user?.role !== 'admin') return next(new HttpError(403, 'Administrator access required'))
  next()
}
