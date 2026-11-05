import { Router } from 'express'
import { z } from 'zod'
import { query } from '../db/pool.js'
import { HttpError, idParam, notFound, parse } from '../lib/http.js'
import { mealOut } from '../lib/serialize.js'
import { addDays, localDate } from '../lib/time.js'
import { requireAuth } from '../middleware/auth.js'
import { searchFoods } from '../services/food.js'

const router = Router()
router.use(['/api/nutrition', '/api/meals'], requireAuth)

const mealFields = {
  foodName: z.string().trim().min(1).max(120),
  quantityG: z.number().positive().max(5000),
  calories: z.number().int().min(0).max(10000),
  proteinG: z.number().min(0).max(1000),
  carbsG: z.number().min(0).max(1000),
  fatG: z.number().min(0).max(1000),
  eatenAt: z.iso.datetime({ offset: true })
}
const mealSchema = z.object({
  ...mealFields,
  proteinG: mealFields.proteinG.default(0),
  carbsG: mealFields.carbsG.default(0),
  fatG: mealFields.fatG.default(0),
  eatenAt: mealFields.eatenAt.optional()
})
const mealUpdateSchema = z.object(mealFields).partial()

const dateParam = (value, tz) => {
  if (!value) return localDate(new Date(), tz)
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) throw new HttpError(400, 'Use a date like 2026-11-05')
  return value
}

async function mealsOn (userId, tz, day) {
  const { rows } = await query(
    'SELECT * FROM meals WHERE user_id = $1 AND to_char(eaten_at AT TIME ZONE $2, \'YYYY-MM-DD\') = $3 ORDER BY eaten_at', [userId, tz, day])
  return rows
}

const totals = (meals) => meals.reduce((t, m) => ({
  calories: t.calories + m.calories,
  proteinG: Math.round((t.proteinG + m.protein_g) * 10) / 10,
  carbsG: Math.round((t.carbsG + m.carbs_g) * 10) / 10,
  fatG: Math.round((t.fatG + m.fat_g) * 10) / 10
}), { calories: 0, proteinG: 0, carbsG: 0, fatG: 0 })

router.get('/api/nutrition/search', async (req, res) => {
  const q = String(req.query.q || '').trim()
  if (q.length < 2) throw new HttpError(400, 'Type at least 2 characters')
  res.json(await searchFoods(q, req.user.locale))
})

router.get('/api/nutrition/day', async (req, res) => {
  const day = dateParam(req.query.date, req.user.timezone)
  const [meals, profile] = await Promise.all([
    mealsOn(req.user.id, req.user.timezone, day),
    query('SELECT calorie_target FROM profiles WHERE user_id = $1', [req.user.id])
  ])
  res.json({ date: day, target: profile.rows[0]?.calorie_target ?? null, totals: totals(meals), meals: meals.map(mealOut) })
})

router.get('/api/nutrition/week', async (req, res) => {
  const tz = req.user.timezone
  const end = dateParam(req.query.end, tz)
  const start = addDays(end, -6)
  const { rows } = await query(
    `SELECT to_char(eaten_at AT TIME ZONE $2, 'YYYY-MM-DD') AS day, sum(calories)::int AS calories
     FROM meals WHERE user_id = $1 AND to_char(eaten_at AT TIME ZONE $2, 'YYYY-MM-DD') BETWEEN $3 AND $4 GROUP BY 1`, [req.user.id, tz, start, end])
  const by = Object.fromEntries(rows.map((r) => [r.day, r.calories]))
  res.json(Array.from({ length: 7 }, (_, i) => addDays(start, i)).map((day) => ({ date: day, calories: by[day] || 0 })))
})

router.get('/api/meals', async (req, res) => {
  const day = dateParam(req.query.date, req.user.timezone)
  const meals = await mealsOn(req.user.id, req.user.timezone, day)
  res.json(meals.map(mealOut))
})

router.get('/api/meals/:id', async (req, res) => {
  const { rows } = await query('SELECT * FROM meals WHERE id = $1 AND user_id = $2', [idParam(req.params.id), req.user.id])
  if (!rows[0]) throw notFound('Meal')
  res.json(mealOut(rows[0]))
})

router.post('/api/meals', async (req, res) => {
  const m = parse(mealSchema, req.body)
  const { rows } = await query(
    `INSERT INTO meals (user_id, food_name, quantity_g, calories, protein_g, carbs_g, fat_g, eaten_at)
     VALUES ($1, $2, $3, $4, $5, $6, $7, COALESCE($8, now())) RETURNING *`,
    [req.user.id, m.foodName, m.quantityG, m.calories, m.proteinG, m.carbsG, m.fatG, m.eatenAt ?? null])
  res.status(201).json(mealOut(rows[0]))
})

router.put('/api/meals/:id', async (req, res) => {
  const m = parse(mealUpdateSchema, req.body)
  const { rows } = await query(
    `UPDATE meals SET food_name = COALESCE($3, food_name), quantity_g = COALESCE($4, quantity_g), calories = COALESCE($5, calories),
       protein_g = COALESCE($6, protein_g), carbs_g = COALESCE($7, carbs_g), fat_g = COALESCE($8, fat_g), eaten_at = COALESCE($9, eaten_at)
     WHERE id = $1 AND user_id = $2 RETURNING *`,
    [idParam(req.params.id), req.user.id, m.foodName ?? null, m.quantityG ?? null, m.calories ?? null, m.proteinG ?? null, m.carbsG ?? null, m.fatG ?? null, m.eatenAt ?? null])
  if (!rows[0]) throw notFound('Meal')
  res.json(mealOut(rows[0]))
})

router.delete('/api/meals/:id', async (req, res) => {
  const { rowCount } = await query('DELETE FROM meals WHERE id = $1 AND user_id = $2', [idParam(req.params.id), req.user.id])
  if (!rowCount) throw notFound('Meal')
  res.status(204).end()
})

export default router
