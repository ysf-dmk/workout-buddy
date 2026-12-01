import { Router } from 'express'
import { requireAuth } from '../middleware/auth.js'
import * as controller from '../controllers/workouts.controller.js'

const router = Router()

router.use('/api/workouts', requireAuth)

router.get('/api/workouts', controller.getWorkouts)
router.get('/api/workouts/active', controller.getActiveWorkout)
router.get('/api/workouts/:id', controller.getWorkout)

router.post('/api/workouts', controller.createWorkout)
router.put('/api/workouts/:id', controller.updateWorkout)
router.delete('/api/workouts/:id', controller.deleteWorkout)

router.post('/api/workouts/:id/exercises', controller.addExercise)
router.delete('/api/workouts/:id/exercises/:entryId', controller.deleteExercise)

router.post('/api/workouts/:id/exercises/:entryId/sets', controller.createSet)
router.put('/api/workouts/:id/sets/:setId', controller.updateSet)
router.delete('/api/workouts/:id/sets/:setId', controller.deleteSet)

router.post('/api/workouts/:id/finish', controller.completeWorkout)

export { workoutSummary } from '../services/workouts.js'
export default router
