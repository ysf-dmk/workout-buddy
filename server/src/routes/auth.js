import { Router } from 'express'
import bcrypt from 'bcryptjs'
import rateLimit from 'express-rate-limit'
import { z } from 'zod'
import { query } from '../db/pool.js'
import { HttpError, parse } from '../lib/http.js'
import { publicUser, profileOut } from '../lib/serialize.js'
import { requireAuth, signToken } from '../middleware/auth.js'

const router = Router()

const limiter = rateLimit({ windowMs: 15 * 60 * 1000, limit: process.env.NODE_ENV === 'test' ? 10000 : 50, standardHeaders: 'draft-8', legacyHeaders: false })

const registerSchema = z.object({
  email: z.string().trim().toLowerCase().pipe(z.email()),
  password: z.string().min(8, 'Password must be at least 8 characters').max(128),
  displayName: z.string().trim().min(1).max(40),
  locale: z.enum(['en', 'fr']).optional(),
  timezone: z.string().max(60).optional()
})

const loginSchema = z.object({
  email: z.string().trim().toLowerCase(),
  password: z.string().min(1)
})

const validTimezone = (tz) => {
  try {
    Intl.DateTimeFormat('en', { timeZone: tz })
    return true
  } catch {
    return false
  }
}

router.post('/api/auth/register', limiter, async (req, res) => {
  const data = parse(registerSchema, req.body)
  const hash = await bcrypt.hash(data.password, 10)
  const role = process.env.ADMIN_EMAIL && data.email === process.env.ADMIN_EMAIL.toLowerCase() ? 'admin' : 'user'
  const timezone = data.timezone && validTimezone(data.timezone) ? data.timezone : 'Europe/Paris'
  const { rows } = await query(
    `INSERT INTO users (email, password_hash, display_name, role, locale, timezone)
     VALUES ($1, $2, $3, $4, $5, $6) ON CONFLICT (email) DO NOTHING RETURNING *`,
    [data.email, hash, data.displayName, role, data.locale || 'en', timezone]
  )
  if (!rows[0]) throw new HttpError(409, 'This email is already registered')
  res.status(201).json({ token: signToken(rows[0]), user: publicUser(rows[0]) })
})

router.post('/api/auth/login', limiter, async (req, res) => {
  const data = parse(loginSchema, req.body)
  const { rows } = await query('SELECT * FROM users WHERE email = $1', [data.email])
  const user = rows[0]
  const ok = user && await bcrypt.compare(data.password, user.password_hash)
  if (!ok) throw new HttpError(401, 'Invalid email or password')
  if (user.status === 'suspended') throw new HttpError(403, 'This account is suspended')
  res.json({ token: signToken(user), user: publicUser(user) })
})

router.post('/api/auth/logout', (_req, res) => {
  res.status(204).end()
})

router.get('/api/me', requireAuth, async (req, res) => {
  const { rows } = await query('SELECT * FROM profiles WHERE user_id = $1', [req.user.id])
  res.json({ user: publicUser(req.user), profile: profileOut(rows[0]) || null })
})

const meSchema = z.object({
  displayName: z.string().trim().min(1).max(40).optional(),
  locale: z.enum(['en', 'fr']).optional(),
  units: z.enum(['metric', 'imperial']).optional(),
  timezone: z.string().max(60).refine(validTimezone, 'Unknown time zone').optional()
})

router.patch('/api/me', requireAuth, async (req, res) => {
  const data = parse(meSchema, req.body)
  const { rows } = await query(
    `UPDATE users SET display_name = COALESCE($2, display_name), locale = COALESCE($3, locale),
       units = COALESCE($4, units), timezone = COALESCE($5, timezone)
     WHERE id = $1 RETURNING *`,
    [req.user.id, data.displayName, data.locale, data.units, data.timezone]
  )
  res.json({ user: publicUser(rows[0]) })
})

router.put('/api/me/password', requireAuth, async (req, res) => {
  const data = parse(z.object({ currentPassword: z.string(), newPassword: registerSchema.shape.password }), req.body)
  const { rows } = await query('SELECT password_hash FROM users WHERE id = $1', [req.user.id])
  if (!await bcrypt.compare(data.currentPassword, rows[0].password_hash)) throw new HttpError(400, 'Current password is incorrect')
  await query('UPDATE users SET password_hash = $2 WHERE id = $1', [req.user.id, await bcrypt.hash(data.newPassword, 10)])
  res.status(204).end()
})

router.delete('/api/me', requireAuth, async (req, res) => {
  const data = parse(z.object({ password: z.string() }), req.body)
  const { rows } = await query('SELECT password_hash FROM users WHERE id = $1', [req.user.id])
  if (!await bcrypt.compare(data.password, rows[0].password_hash)) throw new HttpError(400, 'Password is incorrect')
  await query('DELETE FROM users WHERE id = $1', [req.user.id])
  res.status(204).end()
})

export default router
