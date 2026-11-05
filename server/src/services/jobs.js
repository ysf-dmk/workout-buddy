import { query } from '../db/pool.js'
import { computeStreak, isPlannedDay } from '../lib/streak.js'
import { addDays, localDate, localMinutes } from '../lib/time.js'
import { trainedDates } from './history.js'
import { notify } from './notify.js'

export async function runDailyChecks (now = new Date()) {
  const { rows: users } = await query(
    'SELECT u.id, u.timezone, u.created_at, p.training_days FROM users u JOIN profiles p ON p.user_id = u.id WHERE u.status = \'active\'')
  let missed = 0
  let atRisk = 0
  for (const u of users) {
    const today = localDate(now, u.timezone)
    const yesterday = addDays(today, -1)
    const dates = await trainedDates(u.id, u.timezone)
    const joined = localDate(new Date(u.created_at), u.timezone)
    if (joined < yesterday && isPlannedDay(yesterday, u.training_days) && !dates.includes(yesterday)) {
      const n = await notify(u.id, 'missed_session', { date: yesterday }, { dedupeKey: `missed:${yesterday}`, now })
      if (n) missed++
    }
    const streak = computeStreak(dates, u.training_days, today)
    if (isPlannedDay(today, u.training_days) && !dates.includes(today) && streak > 0 && localMinutes(now, u.timezone) >= 17 * 60) {
      const n = await notify(u.id, 'streak_risk', { streak, date: today }, { dedupeKey: `streak:${today}`, now })
      if (n) atRisk++
    }
  }
  return { usersChecked: users.length, missed, atRisk }
}
