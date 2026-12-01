import { Router } from 'express'
import { requireAuth } from '../middleware/auth.js'
import { list, settings, updateSettings, readAll, read, remove } from '../controllers/notifications.controller.js'

const router = Router()
router.use('/api/notifications', requireAuth)
router.get('/api/notifications', list)
router.get('/api/notifications/settings', settings)
router.put('/api/notifications/settings', updateSettings)
router.post('/api/notifications/read-all', readAll)
router.post('/api/notifications/:id/read', read)
router.delete('/api/notifications/:id', remove)
export default router
