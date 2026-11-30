import { HttpError } from './http.js'
import { addDays, localDate } from './time.js'

// A `YYYY-MM-DD` query value, or today in the user's time zone when it is missing.
export function resolveDate (value, timeZone) {
  if (!value) return localDate(new Date(), timeZone)
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) throw new HttpError(400, 'Use a date like 2026-11-05')
  return value
}

const round1 = (n) => Math.round(n * 10) / 10

export const totals = (meals) => meals.reduce((t, m) => ({
  calories: t.calories + m.calories,
  proteinG: round1(t.proteinG + m.protein_g),
  carbsG: round1(t.carbsG + m.carbs_g),
  fatG: round1(t.fatG + m.fat_g)
}), { calories: 0, proteinG: 0, carbsG: 0, fatG: 0 })

// Seven days ending on `end`, with 0 calories for days without meals.
export function weekSeries (rows, end) {
  const byDay = Object.fromEntries(rows.map((r) => [r.day, r.calories]))
  const start = addDays(end, -6)
  return Array.from({ length: 7 }, (_, i) => addDays(start, i)).map((date) => ({ date, calories: byDay[date] || 0 }))
}
