import { Router } from 'express'
import * as templates from '../controllers/template.controller.js'
import { requireAuth } from '../middleware/auth.js'

const router = Router()
router.use('/api/templates', requireAuth)

router.get('/api/templates', templates.listTemplates)
router.post('/api/templates', templates.createTemplate)
router.post('/api/templates/from-workout/:workoutId', templates.createFromWorkout)
router.post('/api/templates/:id/duplicate', templates.duplicateTemplate)
router.get('/api/templates/:id', templates.getTemplate)
router.put('/api/templates/:id', templates.updateTemplate)
router.delete('/api/templates/:id', templates.deleteTemplate)

export default router
