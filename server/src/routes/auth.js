import { Router } from 'express'
import rateLimit from 'express-rate-limit'
import { changePassword, deleteMe, getMe, login, logout, register, updateMe } from '../controllers/auth.controller.js'
import { requireAuth } from '../middleware/auth.js'

const router = Router()

const limiter = rateLimit({ windowMs: 15 * 60 * 1000, limit: process.env.NODE_ENV === 'test' ? 10000 : 50, standardHeaders: 'draft-8', legacyHeaders: false })

router.post('/api/auth/register', limiter, register)
router.post('/api/auth/login', limiter, login)
router.post('/api/auth/logout', logout)
router.get('/api/me', requireAuth, getMe)
router.patch('/api/me', requireAuth, updateMe)
router.put('/api/me/password', requireAuth, changePassword)
router.delete('/api/me', requireAuth, deleteMe)

export default router
