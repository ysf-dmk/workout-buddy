import { Router } from 'express'
import { dailyChecks } from '../controllers/notifications.controller.js'

const router = Router()
router.post('/api/jobs/daily-checks', dailyChecks)
export default router
