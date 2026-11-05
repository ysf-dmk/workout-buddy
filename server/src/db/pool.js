import pg from 'pg'
import { config } from '../config.js'

pg.types.setTypeParser(1700, (value) => Number(value))

let pool

export function getPool () {
  if (!pool) {
    if (!config.databaseUrl && !process.env.DATABASE_URL) throw new Error('DATABASE_URL is not set')
    const connectionString = process.env.DATABASE_URL || config.databaseUrl
    const ssl = /sslmode=require/.test(connectionString) ? { rejectUnauthorized: false } : undefined
    pool = new pg.Pool({ connectionString, ssl, max: 10 })
  }
  return pool
}

export function query (text, params) {
  return getPool().query(text, params)
}

export async function transaction (work) {
  const client = await getPool().connect()
  try {
    await client.query('BEGIN')
    const result = await work(client)
    await client.query('COMMIT')
    return result
  } catch (err) {
    await client.query('ROLLBACK')
    throw err
  } finally {
    client.release()
  }
}

export async function closePool () {
  if (pool) {
    await pool.end()
    pool = undefined
  }
}
