import { addDays, weekday } from './time.js'

export function computeStreak (trainedDates, trainingDays, today) {
  const trained = new Set(trainedDates)
  const planned = new Set(trainingDays)
  let streak = 0
  let day = today
  for (let i = 0; i < 730; i++) {
    if (trained.has(day)) {
      streak++
    } else if (planned.has(weekday(day)) && day !== today) {
      break
    }
    day = addDays(day, -1)
  }
  return streak
}

export function isPlannedDay (isoDate, trainingDays) {
  return trainingDays.includes(weekday(isoDate))
}

export function nextPlannedDay (today, trainingDays, trainedToday) {
  if (!trainingDays.length) return null
  for (let i = trainedToday ? 1 : 0; i < 8; i++) {
    const day = addDays(today, i)
    if (trainingDays.includes(weekday(day))) return day
  }
  return null
}
