import { config } from '../config.js'
import { query } from '../db/pool.js'
import { HttpError } from '../lib/http.js'
import { personalRecord } from '../lib/progression.js'
import { computeStreak } from '../lib/streak.js'
import { localDate } from '../lib/time.js'
import { exerciseSessions, trainedDates } from './history.js'

const DAYS = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat']

export async function buildContext (user) {
  const tz = user.timezone
  const today = localDate(new Date(), tz)
  const [profile, recent, meals] = await Promise.all([
    query('SELECT * FROM profiles WHERE user_id = $1', [user.id]),
    query(
      `SELECT w.id, w.name, w.finished_at, e.id AS exercise_id, e.name AS exercise, s.reps, s.weight_kg
       FROM workouts w JOIN workout_exercises we ON we.workout_id = w.id JOIN exercises e ON e.id = we.exercise_id
       JOIN sets s ON s.workout_exercise_id = we.id
       WHERE w.user_id = $1 AND w.finished_at > now() - interval '21 days' ORDER BY w.finished_at DESC, we.position, s.id`, [user.id]),
    query(
      `SELECT sum(calories)::int AS calories, sum(protein_g) AS protein FROM meals
       WHERE user_id = $1 AND to_char(eaten_at AT TIME ZONE $2, 'YYYY-MM-DD') = $3`, [user.id, tz, today])
  ])
  const p = profile.rows[0]
  const lines = [`Name: ${user.display_name}. Today: ${today}. Units preference: ${user.units}.`]
  if (p) {
    lines.push(`Goal: ${p.goal.replace('_', ' ')}. Experience: ${p.experience}. Training days: ${p.training_days.map((d) => DAYS[d]).join(', ')}.`)
    lines.push(`Current streak: ${computeStreak(await trainedDates(user.id, tz), p.training_days, today)} sessions.`)
    if (p.calorie_target) lines.push(`Daily calorie target: ${p.calorie_target} kcal.`)
  } else {
    lines.push('No training profile yet.')
  }
  const workouts = new Map()
  for (const r of recent.rows) {
    if (!workouts.has(r.id)) workouts.set(r.id, { date: localDate(new Date(r.finished_at), tz), name: r.name, ex: new Map() })
    const w = workouts.get(r.id)
    if (!w.ex.has(r.exercise)) w.ex.set(r.exercise, [])
    w.ex.get(r.exercise).push(`${r.reps}x${r.weight_kg}kg`)
  }
  if (workouts.size) {
    lines.push('Workouts in the last 21 days:')
    for (const w of [...workouts.values()].slice(0, 10)) {
      lines.push(`- ${w.date}${w.name ? ` (${w.name})` : ''}: ${[...w.ex.entries()].map(([n, s]) => `${n} ${s.join(', ')}`).join('; ')}`)
    }
    const ids = [...new Set(recent.rows.map((r) => r.exercise_id))].slice(0, 8)
    const prs = []
    for (const id of ids) {
      const rec = personalRecord(await exerciseSessions(user.id, id))
      const name = recent.rows.find((r) => r.exercise_id === id).exercise
      if (rec) prs.push(`${name} ${rec.weight}kg x${rec.reps}`)
    }
    if (prs.length) lines.push(`Personal records: ${prs.join('; ')}.`)
  } else {
    lines.push('No workouts logged in the last 21 days.')
  }
  const m = meals.rows[0]
  if (m?.calories) lines.push(`Logged today: ${m.calories} kcal, ${Math.round(m.protein || 0)} g protein.`)
  return lines.join('\n')
}

export function systemPrompt (context, locale) {
  return [
    'You are the Workout Buddy coach, a friendly, encouraging strength and fitness coach inside a workout tracking app.',
    `Always answer in ${locale === 'fr' ? 'French' : 'English'}.`,
    'Keep answers short and practical (under 180 words), use the user data below when relevant, and be specific about sets, reps and weights.',
    'Use simple language that a beginner understands. Never shame the user.',
    'You are not a doctor: for pain, injury, medical conditions, medication or eating disorders, tell the user to see a qualified professional and do not give a diagnosis.',
    'Do not invent data that is not in the user data.',
    '',
    'User data:',
    context
  ].join('\n')
}

export async function askCoach ({ system, history, message, fetchImpl = fetch }) {
  const key = process.env.GEMINI_API_KEY || config.geminiApiKey
  if (!key) throw new HttpError(503, 'The AI coach is not configured yet')
  const model = process.env.GEMINI_MODEL || config.geminiModel
  const contents = [...history, { role: 'user', content: message }].map((m) => ({ role: m.role === 'assistant' ? 'model' : 'user', parts: [{ text: m.content }] }))
  let response
  try {
    response = await fetchImpl(`https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent`, {
      method: 'POST',
      headers: { 'content-type': 'application/json', 'x-goog-api-key': key },
      body: JSON.stringify({ systemInstruction: { parts: [{ text: system }] }, contents, generationConfig: { temperature: 0.6, maxOutputTokens: 800 } }),
      signal: AbortSignal.timeout(30000)
    })
  } catch {
    throw new HttpError(503, 'The AI coach is unavailable right now, try again in a moment')
  }
  if (response.status === 429) throw new HttpError(429, 'The AI coach is busy, try again in a minute')
  if (!response.ok) throw new HttpError(503, 'The AI coach is unavailable right now, try again in a moment')
  const body = await response.json()
  const text = body.candidates?.[0]?.content?.parts?.map((p) => p.text).filter(Boolean).join('').trim()
  if (!text) throw new HttpError(503, 'The AI coach could not answer that, try rephrasing')
  return text
}
