import { Router } from 'express'
import { z } from 'zod'
import { query } from '../db/pool.js'
import { idParam, notFound, parse } from '../lib/http.js'
import { requireAuth } from '../middleware/auth.js'
import { getSettings } from '../services/notify.js'

const router = Router()
router.use('/api/notifications', requireAuth)

const settingsOut = (s) => ({ enabled: s.enabled, maxPerDay: s.max_per_day, quietStart: String(s.quiet_start).slice(0, 5), quietEnd: String(s.quiet_end).slice(0, 5) })
const time = z.string().regex(/^([01]\d|2[0-3]):[0-5]\d$/, 'Use HH:MM')

router.get('/api/notifications', async (req, res) => {
  const { rows } = await query(
    'SELECT * FROM notifications WHERE user_id = $1 AND deliver_at <= now() ORDER BY deliver_at DESC LIMIT 50', [req.user.id])
  res.json({
    unread: rows.filter((n) => !n.read_at).length,
    items: rows.map((n) => ({ id: n.id, type: n.type, payload: n.payload, read: !!n.read_at, createdAt: n.deliver_at }))
  })
})

router.get('/api/notifications/settings', async (req, res) => {
  res.json(settingsOut(await getSettings(req.user.id)))
})

router.put('/api/notifications/settings', async (req, res) => {
  const s = parse(z.object({ enabled: z.boolean(), maxPerDay: z.number().int().min(1).max(10), quietStart: time, quietEnd: time }), req.body)
  const { rows } = await query(
    `INSERT INTO notification_settings (user_id, enabled, max_per_day, quiet_start, quiet_end) VALUES ($1, $2, $3, $4, $5)
     ON CONFLICT (user_id) DO UPDATE SET enabled = $2, max_per_day = $3, quiet_start = $4, quiet_end = $5 RETURNING *`,
    [req.user.id, s.enabled, s.maxPerDay, s.quietStart, s.quietEnd])
  res.json(settingsOut(rows[0]))
})

router.post('/api/notifications/read-all', async (req, res) => {
  await query('UPDATE notifications SET read_at = now() WHERE user_id = $1 AND read_at IS NULL AND deliver_at <= now()', [req.user.id])
  res.status(204).end()
})

router.post('/api/notifications/:id/read', async (req, res) => {
  const { rowCount } = await query('UPDATE notifications SET read_at = COALESCE(read_at, now()) WHERE id = $1 AND user_id = $2', [idParam(req.params.id), req.user.id])
  if (!rowCount) throw notFound('Notification')
  res.status(204).end()
})

router.delete('/api/notifications/:id', async (req, res) => {
  const { rowCount } = await query('DELETE FROM notifications WHERE id = $1 AND user_id = $2', [idParam(req.params.id), req.user.id])
  if (!rowCount) throw notFound('Notification')
  res.status(204).end()
})

export default router
