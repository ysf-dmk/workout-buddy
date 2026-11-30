import { Router } from 'express'
import * as nutrition from '../controllers/nutrition.controller.js'
import { requireAuth } from '../middleware/auth.js'

const router = Router()
router.use(['/api/nutrition', '/api/meals'], requireAuth)

router.get('/api/nutrition/search', nutrition.searchFood)
router.get('/api/nutrition/day', nutrition.getDay)
router.get('/api/nutrition/week', nutrition.getWeek)

router.get('/api/meals', nutrition.listMeals)
router.get('/api/meals/:id', nutrition.getMeal)
router.post('/api/meals', nutrition.createMeal)
router.put('/api/meals/:id', nutrition.updateMeal)
router.delete('/api/meals/:id', nutrition.deleteMeal)

export default router
