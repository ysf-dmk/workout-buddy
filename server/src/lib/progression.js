const round = (n, step = 0.25) => Math.round(n / step) * step

export function estimatedOneRepMax (weight, reps) {
  if (!weight || !reps) return 0
  if (reps === 1) return weight
  return round(weight * (1 + reps / 30), 0.5)
}

export function sessionStats (sets) {
  const valid = sets.filter((s) => s.reps > 0)
  if (!valid.length) return null
  const topWeight = Math.max(...valid.map((s) => s.weight_kg))
  const atTop = valid.filter((s) => s.weight_kg === topWeight)
  return {
    topWeight,
    topReps: Math.max(...atTop.map((s) => s.reps)),
    minRepsAtTop: Math.min(...atTop.map((s) => s.reps)),
    setsAtTop: atTop.length,
    volume: valid.reduce((sum, s) => sum + s.reps * s.weight_kg, 0),
    totalReps: valid.reduce((sum, s) => sum + s.reps, 0),
    e1rm: Math.max(...valid.map((s) => estimatedOneRepMax(s.weight_kg, s.reps)))
  }
}

export function initialTarget (sets) {
  const stats = sessionStats(sets)
  if (!stats) return null
  return { sets: stats.setsAtTop, reps: stats.minRepsAtTop, weight: stats.topWeight }
}

export function hitTarget (sets, target) {
  const good = sets.filter((s) => s.reps >= target.reps && s.weight_kg >= target.weight)
  return good.length >= target.sets
}

export function nextTarget (target) {
  if (target.weight <= 0) return { sets: target.sets, reps: target.reps + 1, weight: 0 }
  const increment = target.weight < 20 ? 1 : 2.5
  return { sets: target.sets, reps: target.reps, weight: round(target.weight + increment) }
}

export function shouldSuggest (sessionsSince, target) {
  if (sessionsSince.length < 2) return false
  const lastTwo = sessionsSince.slice(-2)
  return lastTwo.every((session) => hitTarget(session.sets, target))
}

export function isImprovement (stats, best) {
  if (!best) return true
  if (stats.topWeight > best.topWeight) return true
  return stats.topWeight === best.topWeight && stats.topReps > best.topReps
}

export function plateauState (sessions) {
  let best = null
  let sinceImprovement = 0
  for (const session of sessions) {
    const stats = sessionStats(session.sets)
    if (!stats) continue
    if (isImprovement(stats, best)) {
      best = { topWeight: stats.topWeight, topReps: stats.topReps }
      sinceImprovement = 0
    } else {
      sinceImprovement++
    }
  }
  return { plateaued: sinceImprovement >= 4, sessionsWithoutProgress: sinceImprovement }
}

export function personalRecord (sessions) {
  let record = null
  for (const session of sessions) {
    for (const s of session.sets) {
      if (s.reps <= 0) continue
      const e1rm = estimatedOneRepMax(s.weight_kg, s.reps)
      if (!record || s.weight_kg > record.weight || (s.weight_kg === record.weight && s.reps > record.reps)) {
        record = { ...record, weight: s.weight_kg, reps: s.reps, date: session.date, workoutId: session.workoutId }
      }
      if (!record.bestE1rm || e1rm > record.bestE1rm) record.bestE1rm = e1rm
    }
  }
  return record
}
