import { Router } from 'express'
import rateLimit from 'express-rate-limit'
import { z } from 'zod'
import { query } from '../db/pool.js'
import { parse } from '../lib/http.js'
import { requireAuth } from '../middleware/auth.js'
import { askCoach, buildContext, systemPrompt } from '../services/coach.js'

const router = Router()
router.use('/api/coach', requireAuth)

const limiter = rateLimit({ windowMs: 60 * 1000, limit: process.env.NODE_ENV === 'test' ? 1000 : 8, keyGenerator: (req) => String(req.user.id), standardHeaders: 'draft-8', legacyHeaders: false })
const out = (m) => ({ id: m.id, role: m.role, content: m.content, createdAt: m.created_at })

router.get('/api/coach/messages', async (req, res) => {
  const { rows } = await query('SELECT * FROM (SELECT * FROM coach_messages WHERE user_id = $1 ORDER BY id DESC LIMIT 60) m ORDER BY id', [req.user.id])
  res.json(rows.map(out))
})

router.post('/api/coach/messages', limiter, async (req, res) => {
  const { content } = parse(z.object({ content: z.string().trim().min(1).max(1000) }), req.body)
  const { rows: history } = await query(
    'SELECT role, content FROM (SELECT * FROM coach_messages WHERE user_id = $1 ORDER BY id DESC LIMIT 12) m ORDER BY id', [req.user.id])
  const reply = await askCoach({ system: systemPrompt(await buildContext(req.user), req.user.locale), history, message: content })
  const { rows } = await query(
    'INSERT INTO coach_messages (user_id, role, content) VALUES ($1, \'user\', $2), ($1, \'assistant\', $3) RETURNING *', [req.user.id, content, reply])
  res.status(201).json(rows.map(out))
})

router.delete('/api/coach/messages', async (req, res) => {
  await query('DELETE FROM coach_messages WHERE user_id = $1', [req.user.id])
  res.status(204).end()
})

export default router
