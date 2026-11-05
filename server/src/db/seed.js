import { query } from './pool.js'
import { EXERCISES } from '../seed/exercises.js'
import { VIDEOS } from '../seed/videos.js'

export async function seedExercises () {
  const { rows } = await query('SELECT count(*)::int AS n FROM exercises')
  if (rows[0].n > 0) {
    for (const [name, url] of Object.entries(VIDEOS)) {
      await query('UPDATE exercises SET video_url = $2 WHERE name = $1 AND video_url IS NULL', [name, url])
    }
    return 0
  }
  for (const [name, nameFr, muscle, equipment, description, descriptionFr] of EXERCISES) {
    await query(
      `INSERT INTO exercises (name, name_fr, description, description_fr, muscle_group, equipment, video_url)
       VALUES ($1, $2, $3, $4, $5, $6, $7)`, [name, nameFr, description, descriptionFr, muscle, equipment, VIDEOS[name] || null])
  }
  return EXERCISES.length
}
