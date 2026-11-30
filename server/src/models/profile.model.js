import { query } from '../db/pool.js'

export async function findByUserId (userId) {
  const { rows } = await query('SELECT * FROM profiles WHERE user_id = $1', [userId])
  return rows[0] ?? null
}

// Creates or replaces the profile. `created` tells the controller whether to answer 201 or 200.
export async function upsertProfile (userId, p) {
  const { rows } = await query(
    `INSERT INTO profiles (user_id, goal, experience, training_days, gym, buddy_opt_in, calorie_target)
     VALUES ($1, $2, $3, $4, $5, $6, $7)
     ON CONFLICT (user_id) DO UPDATE SET goal = $2, experience = $3, training_days = $4, gym = $5,
       buddy_opt_in = $6, calorie_target = $7, updated_at = now()
     RETURNING *, (xmax = 0) AS inserted`,
    [userId, p.goal, p.experience, p.trainingDays, p.gym, p.buddyOptIn, p.calorieTarget ?? null]
  )
  return { profile: rows[0], created: rows[0].inserted }
}
