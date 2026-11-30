import { Router } from 'express'
import { z } from 'zod'
import { query } from '../db/pool.js'
import { notFound, parse } from '../lib/http.js'
import { profileOut } from '../lib/serialize.js'
import { requireAuth } from '../middleware/auth.js'

const router = Router()

export const profileSchema = z.object({
  goal: z.enum(['build_muscle', 'lose_fat', 'get_stronger', 'stay_fit']),
  experience: z.enum(['beginner', 'intermediate', 'advanced']),
  trainingDays: z.array(z.number().int().min(0).max(6)).min(1, 'Pick at least one training day').max(7)
    .transform((days) => [...new Set(days)].sort()),
  gym: z.string().trim().min(1, 'Gym is required').max(80),
  buddyOptIn: z.boolean().optional().default(false),
  calorieTarget: z.number().int().min(800).max(6000).nullable().optional()
})

router.get('/api/profile', requireAuth, async (req, res) => {
  const { rows } = await query('SELECT * FROM profiles WHERE user_id = $1', [req.user.id])
  if (!rows[0]) throw notFound('Profile')
  res.json(profileOut(rows[0]))
})

router.put('/api/profile', requireAuth, async (req, res) => {
  const p = parse(profileSchema, req.body)
  const { rows, command } = await query(
    `INSERT INTO profiles (user_id, goal, experience, training_days, gym, buddy_opt_in, calorie_target)
     VALUES ($1, $2, $3, $4, $5, $6, $7)
     ON CONFLICT (user_id) DO UPDATE SET goal = $2, experience = $3, training_days = $4, gym = $5,
       buddy_opt_in = $6, calorie_target = $7, updated_at = now()
     RETURNING *, (xmax = 0) AS inserted`,
    [req.user.id, p.goal, p.experience, p.trainingDays, p.gym, p.buddyOptIn, p.calorieTarget ?? null]
  )
  res.status(rows[0].inserted && command === 'INSERT' ? 201 : 200).json(profileOut(rows[0]))
})

export default router
