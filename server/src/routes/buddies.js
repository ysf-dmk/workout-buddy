import { Router } from 'express'
import { acceptRequest, cancelRequest, createRequest, declineRequest, endCurrentPair, getCandidates, getCurrentPair, getRequests, getSharedWorkout } from '../controllers/buddies.controller.js'
import { requireAuth } from '../middleware/auth.js'

const router = Router()
router.use('/api/buddies', requireAuth)

router.get('/api/buddies/candidates', getCandidates)
router.get('/api/buddies/requests', getRequests)
router.post('/api/buddies/requests', createRequest)
router.post('/api/buddies/requests/:id/accept', acceptRequest)
router.post('/api/buddies/requests/:id/decline', declineRequest)
router.delete('/api/buddies/requests/:id', cancelRequest)
router.get('/api/buddies/current', getCurrentPair)
router.get('/api/buddies/current/workouts/:workoutId', getSharedWorkout)
router.delete('/api/buddies/current', endCurrentPair)

export default router
