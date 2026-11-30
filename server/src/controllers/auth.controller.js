import bcrypt from 'bcryptjs'
import { HttpError, parse } from '../lib/http.js'
import { roleFor, timezoneFor } from '../lib/accounts.js'
import { publicUser, profileOut } from '../lib/serialize.js'
import { runUserCleanup } from '../lib/userCleanup.js'
import { signToken } from '../middleware/auth.js'
import User from '../models/user.model.js'
import { changePasswordSchema, deleteAccountSchema, loginSchema, registerSchema, updateMeSchema } from '../validators/auth.js'

export async function register (req, res, next) {
  try {
    const data = parse(registerSchema, req.body)
    const user = await User.create({
      email: data.email,
      passwordHash: await bcrypt.hash(data.password, 10),
      displayName: data.displayName,
      role: roleFor(data.email, process.env.ADMIN_EMAIL),
      locale: data.locale || 'en',
      timezone: timezoneFor(data.timezone)
    })
    res.status(201).json({ token: signToken(user), user: publicUser(user) })
  } catch (err) {
    next(err.code === 11000 ? new HttpError(409, 'This email is already registered') : err)
  }
}

export async function login (req, res, next) {
  try {
    const data = parse(loginSchema, req.body)
    const user = await User.findOne({ email: data.email }).select('+passwordHash')
    const ok = user && await bcrypt.compare(data.password, user.passwordHash)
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
    const user = await User.findById(req.user.id).lean()
    res.json({ user: publicUser(user), profile: profileOut(user.profile) })
  } catch (err) {
    next(err)
  }
}

export async function updateMe (req, res, next) {
  try {
    const data = parse(updateMeSchema, req.body)
    const user = await User.findByIdAndUpdate(req.user.id, { $set: data }, { returnDocument: 'after', runValidators: true })
    res.json({ user: publicUser(user) })
  } catch (err) {
    next(err)
  }
}

export async function changePassword (req, res, next) {
  try {
    const data = parse(changePasswordSchema, req.body)
    const user = await User.findById(req.user.id).select('+passwordHash')
    if (!await bcrypt.compare(data.currentPassword, user.passwordHash)) throw new HttpError(400, 'Current password is incorrect')
    user.passwordHash = await bcrypt.hash(data.newPassword, 10)
    await user.save()
    res.status(204).end()
  } catch (err) {
    next(err)
  }
}

export async function deleteMe (req, res, next) {
  try {
    const data = parse(deleteAccountSchema, req.body)
    const user = await User.findById(req.user.id).select('+passwordHash')
    if (!await bcrypt.compare(data.password, user.passwordHash)) throw new HttpError(400, 'Password is incorrect')
    await User.deleteOne({ _id: user._id })
    await runUserCleanup(req.user.id)
    res.status(204).end()
  } catch (err) {
    next(err)
  }
}
