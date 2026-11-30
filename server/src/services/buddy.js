import { findActivePair } from '../models/buddy.model.js'

export async function activePair (userId) {
  const pair = await findActivePair(userId)
  if (!pair) return null
  return { ...pair, buddyId: pair.user_a_id === userId ? pair.user_b_id : pair.user_a_id }
}
