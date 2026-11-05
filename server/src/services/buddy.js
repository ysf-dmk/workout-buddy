import { query } from '../db/pool.js'

export async function activePair (userId) {
  const { rows } = await query(
    'SELECT * FROM buddy_pairs WHERE ended_at IS NULL AND (user_a_id = $1 OR user_b_id = $1) LIMIT 1', [userId])
  const pair = rows[0]
  if (!pair) return null
  return { ...pair, buddyId: pair.user_a_id === userId ? pair.user_b_id : pair.user_a_id }
}
