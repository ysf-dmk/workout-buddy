import bcrypt from 'bcryptjs'
import { HttpError, parse } from '../lib/http.js'
import { roleFor, timezoneFor } from '../lib/accounts.js'
import { profileOut, publicUser } from '../lib/serialize.js'
import { signToken } from '../middleware/auth.js'
import * as Profile from '../models/profile.model.js'
import * as User from '../models/user.model.js'
import { changePasswordSchema, deleteAccountSchema, loginSchema, registerSchema, updateMeSchema } from '../validators/auth.js'

export async function register (req, res, next) {
  try {
    const data = parse(registerSchema, req.body)
    const user = await User.createUser({
      email: data.email,
      passwordHash: await bcrypt.hash(data.password, 10),
      displayName: data.displayName,
      role: roleFor(data.email, process.env.ADMIN_EMAIL),
      locale: data.locale || 'en',
      timezone: timezoneFor(data.timezone)
    })
    if (!user) throw new HttpError(409, 'This email is already registered')
    res.status(201).json({ token: signToken(user), user: publicUser(user) })
  } catch (err) {
    next(err)
  }
}

export async function login (req, res, next) {
  try {
    const data = parse(loginSchema, req.body)
    const user = await User.findByEmail(data.email)
    const ok = user && await bcrypt.compare(data.password, user.password_hash)
    if (!ok) throw new HttpError(401, 'Invalid email or password')
    if (user.status === 'suspended') throw new HttpError(403, 'This account is suspended')
    res.json({ token: signToken(user), user: publicUser(user) })
  } catch (err) {
    next(err)
  }
}

export function logout (_req, res) {
  res.status(204).end()
}

export async function getMe (req, res, next) {
  try {
    const profile = await Profile.findByUserId(req.user.id)
    res.json({ user: publicUser(req.user), profile: profileOut(profile) || null })
  } catch (err) {
    next(err)
  }
}

export async function updateMe (req, res, next) {
  try {
    const user = await User.updateUser(req.user.id, parse(updateMeSchema, req.body))
    res.json({ user: publicUser(user) })
  } catch (err) {
    next(err)
  }
}

export async function changePassword (req, res, next) {
  try {
    const data = parse(changePasswordSchema, req.body)
    const hash = await User.findPasswordHash(req.user.id)
    if (!await bcrypt.compare(data.currentPassword, hash)) throw new HttpError(400, 'Current password is incorrect')
    await User.setPasswordHash(req.user.id, await bcrypt.hash(data.newPassword, 10))
    res.status(204).end()
  } catch (err) {
    next(err)
  }
}

export async function deleteMe (req, res, next) {
  try {
    const data = parse(deleteAccountSchema, req.body)
    const hash = await User.findPasswordHash(req.user.id)
    if (!await bcrypt.compare(data.password, hash)) throw new HttpError(400, 'Password is incorrect')
    await User.deleteUser(req.user.id)
    res.status(204).end()
  } catch (err) {
    next(err)
  }
}
