import { query } from '../db/pool.js'

const DAY = 'to_char(eaten_at AT TIME ZONE $2, \'YYYY-MM-DD\')'

export async function listOnDay (userId, timeZone, day) {
  const { rows } = await query(`SELECT * FROM meals WHERE user_id = $1 AND ${DAY} = $3 ORDER BY eaten_at`, [userId, timeZone, day])
  return rows
}

export async function findForUser (userId, id) {
  const { rows } = await query('SELECT * FROM meals WHERE id = $1 AND user_id = $2', [id, userId])
  return rows[0] ?? null
}

export async function createMeal (userId, m) {
  const { rows } = await query(
    `INSERT INTO meals (user_id, food_name, quantity_g, calories, protein_g, carbs_g, fat_g, eaten_at)
     VALUES ($1, $2, $3, $4, $5, $6, $7, COALESCE($8, now())) RETURNING *`,
    [userId, m.foodName, m.quantityG, m.calories, m.proteinG, m.carbsG, m.fatG, m.eatenAt ?? null]
  )
  return rows[0]
}

// Only the given fields change. Returns null when the meal is not the user's.
export async function updateMeal (userId, id, m) {
  const { rows } = await query(
    `UPDATE meals SET food_name = COALESCE($3, food_name), quantity_g = COALESCE($4, quantity_g), calories = COALESCE($5, calories),
       protein_g = COALESCE($6, protein_g), carbs_g = COALESCE($7, carbs_g), fat_g = COALESCE($8, fat_g), eaten_at = COALESCE($9, eaten_at)
     WHERE id = $1 AND user_id = $2 RETURNING *`,
    [id, userId, m.foodName ?? null, m.quantityG ?? null, m.calories ?? null, m.proteinG ?? null, m.carbsG ?? null, m.fatG ?? null, m.eatenAt ?? null]
  )
  return rows[0] ?? null
}

export async function deleteMeal (userId, id) {
  const { rowCount } = await query('DELETE FROM meals WHERE id = $1 AND user_id = $2', [id, userId])
  return rowCount > 0
}

// Calories per local day between two dates (inclusive); days without meals are missing.
export async function caloriesByDay (userId, timeZone, from, to) {
  const { rows } = await query(
    `SELECT ${DAY} AS day, sum(calories)::int AS calories
     FROM meals WHERE user_id = $1 AND ${DAY} BETWEEN $3 AND $4 GROUP BY 1`,
    [userId, timeZone, from, to]
  )
  return rows
}

export async function dayTotals (userId, timeZone, day) {
  const { rows } = await query(
    `SELECT sum(calories)::int AS calories, sum(protein_g) AS protein FROM meals WHERE user_id = $1 AND ${DAY} = $3`,
    [userId, timeZone, day]
  )
  return rows[0]
}
