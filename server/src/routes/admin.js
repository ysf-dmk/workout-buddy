import { Router } from 'express'
import { requireAdmin, requireAuth } from '../middleware/auth.js'
import { stats, users, user, suspend, reactivate, remove } from '../controllers/admin.controller.js'

const router = Router()
router.use('/api/admin', requireAuth, requireAdmin)
router.get('/api/admin/stats', stats)
router.get('/api/admin/users', users)
router.get('/api/admin/users/:id', user)
router.post('/api/admin/users/:id/suspend', suspend)
router.post('/api/admin/users/:id/reactivate', reactivate)
router.delete('/api/admin/users/:id', remove)
export default router
