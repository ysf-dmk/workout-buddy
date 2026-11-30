import { query } from '../db/pool.js'

// All SQL for the users table lives here. Controllers never write SQL.

// Returns the new row, or null when the email is already registered.
export async function createUser ({ email, passwordHash, displayName, role, locale, timezone }) {
  const { rows } = await query(
    `INSERT INTO users (email, password_hash, display_name, role, locale, timezone)
     VALUES ($1, $2, $3, $4, $5, $6) ON CONFLICT (email) DO NOTHING RETURNING *`,
    [email, passwordHash, displayName, role, locale, timezone]
  )
  return rows[0] ?? null
}

export async function findByEmail (email) {
  const { rows } = await query('SELECT * FROM users WHERE email = $1', [email])
  return rows[0] ?? null
}

// The columns requireAuth puts on req.user (never the password hash).
export async function findSessionUser (id) {
  const { rows } = await query('SELECT id, email, display_name, role, status, locale, units, timezone, created_at FROM users WHERE id = $1', [id])
  return rows[0] ?? null
}

export async function findPasswordHash (id) {
  const { rows } = await query('SELECT password_hash FROM users WHERE id = $1', [id])
  return rows[0]?.password_hash ?? null
}

// Only the fields that are given are changed.
export async function updateUser (id, { displayName, locale, units, timezone }) {
  const { rows } = await query(
    `UPDATE users SET display_name = COALESCE($2, display_name), locale = COALESCE($3, locale),
       units = COALESCE($4, units), timezone = COALESCE($5, timezone)
     WHERE id = $1 RETURNING *`,
    [id, displayName, locale, units, timezone]
  )
  return rows[0] ?? null
}

export async function setPasswordHash (id, passwordHash) {
  await query('UPDATE users SET password_hash = $2 WHERE id = $1', [id, passwordHash])
}

// Everything the user owns is deleted by ON DELETE CASCADE.
export async function deleteUser (id) {
  const { rowCount } = await query('DELETE FROM users WHERE id = $1', [id])
  return rowCount > 0
}
