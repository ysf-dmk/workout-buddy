import jwt from 'jsonwebtoken'
import { config } from '../config.js'
import { HttpError } from '../lib/http.js'
import { findSessionUser } from '../models/user.model.js'

export function signToken (user) {
  return jwt.sign({ sub: user.id, role: user.role }, config.jwtSecret, { expiresIn: config.jwtExpiresIn })
}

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
    const user = await findSessionUser(payload.sub)
    if (!user) throw new HttpError(401, 'Session expired, please log in again')
    if (user.status === 'suspended') throw new HttpError(403, 'This account is suspended')
    req.user = user
    next()
  } catch (err) {
    next(err)
  }
}

export function requireAdmin (req, _res, next) {
  if (req.user?.role !== 'admin') return next(new HttpError(403, 'Administrator access required'))
  next()
}
