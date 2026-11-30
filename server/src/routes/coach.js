import { Router } from 'express'
import rateLimit from 'express-rate-limit'
import * as coach from '../controllers/coach.controller.js'
import { requireAuth } from '../middleware/auth.js'

const router = Router()
router.use('/api/coach', requireAuth)

const limiter = rateLimit({
  windowMs: 60 * 1000,
  limit: process.env.NODE_ENV === 'test' ? 1000 : 8,
  keyGenerator: (req) => String(req.user.id),
  standardHeaders: 'draft-8',
  legacyHeaders: false
})

router.get('/api/coach/messages', coach.listMessages)
router.post('/api/coach/messages', limiter, coach.sendMessage)
router.delete('/api/coach/messages', coach.clearMessages)

export default router
