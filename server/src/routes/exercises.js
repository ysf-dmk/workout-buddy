import { Router } from 'express'
import { createExercise, deleteExercise, editExercise, getExercise, getExerciseFilters, getExercises } from '../controllers/exercises.controller.js'
import { requireAdmin, requireAuth } from '../middleware/auth.js'

const router = Router()

router.get('/api/exercises', requireAuth, getExercises)
router.get('/api/exercises/filters', requireAuth, getExerciseFilters)
router.get('/api/exercises/:id', requireAuth, getExercise)
router.post('/api/exercises', requireAuth, requireAdmin, createExercise)
router.put('/api/exercises/:id', requireAuth, requireAdmin, editExercise)
router.delete('/api/exercises/:id', requireAuth, requireAdmin, deleteExercise)

export default router
