import { Router } from 'express'
import { getProfile, saveProfile } from '../controllers/profile.controller.js'
import { requireAuth } from '../middleware/auth.js'

const router = Router()

router.get('/api/profile', requireAuth, getProfile)
router.put('/api/profile', requireAuth, saveProfile)

export default router
