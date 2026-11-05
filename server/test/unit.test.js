import { describe, it, expect } from 'vitest'
import { estimatedOneRepMax, hitTarget, initialTarget, nextTarget, personalRecord, plateauState, sessionStats, shouldSuggest } from '../src/lib/progression.js'
import { computeStreak, nextPlannedDay } from '../src/lib/streak.js'
import { addDays, isInQuietHours, localDate, minutesUntil, weekday } from '../src/lib/time.js'
import { compatibility } from '../src/lib/matching.js'

const s = (reps, weight) => ({ reps, weight_kg: weight })

describe('progression rules', () => {
  it('computes session stats and the estimated one-rep max', () => {
    expect(sessionStats([])).toBeNull()
    expect(sessionStats([s(8, 60), s(6, 70), s(5, 70)])).toMatchObject({ topWeight: 70, topReps: 6, minRepsAtTop: 5, setsAtTop: 2, volume: 1250 })
    expect(estimatedOneRepMax(100, 1)).toBe(100)
    expect(estimatedOneRepMax(100, 5)).toBe(116.5)
    expect(estimatedOneRepMax(0, 10)).toBe(0)
  })

  it('derives the first target and checks it', () => {
    expect(initialTarget([s(0, 10)])).toBeNull()
    const t = initialTarget([s(10, 50), s(8, 60), s(7, 60)])
    expect(t).toEqual({ sets: 2, reps: 7, weight: 60 })
    expect(hitTarget([s(7, 60), s(8, 60)], t)).toBe(true)
    expect(hitTarget([s(7, 60), s(6, 60)], t)).toBe(false)
  })

  it('suggests only after two consecutive hits, with small conservative steps', () => {
    const t = { sets: 1, reps: 5, weight: 100 }
    expect(shouldSuggest([{ sets: [s(5, 100)] }], t)).toBe(false)
    expect(shouldSuggest([{ sets: [s(5, 100)] }, { sets: [s(4, 100)] }], t)).toBe(false)
    expect(shouldSuggest([{ sets: [s(4, 100)] }, { sets: [s(5, 100)] }, { sets: [s(6, 100)] }], t)).toBe(true)
    expect(nextTarget(t)).toEqual({ sets: 1, reps: 5, weight: 102.5 })
    expect(nextTarget({ sets: 3, reps: 12, weight: 8 })).toEqual({ sets: 3, reps: 12, weight: 9 })
    expect(nextTarget({ sets: 3, reps: 8, weight: 0 })).toEqual({ sets: 3, reps: 9, weight: 0 })
  })

  it('detects plateaus and personal records', () => {
    const sessions = [[s(5, 100)], [s(5, 100)], [s(4, 100)], [s(5, 100)], [s(5, 95)]].map((sets, i) => ({ sets, date: i, workoutId: i }))
    expect(plateauState(sessions)).toEqual({ plateaued: true, sessionsWithoutProgress: 4 })
    expect(plateauState([...sessions, { sets: [s(6, 100)] }]).plateaued).toBe(false)
    expect(plateauState([{ sets: [] }])).toEqual({ plateaued: false, sessionsWithoutProgress: 0 })
    expect(personalRecord(sessions)).toMatchObject({ weight: 100, reps: 5, workoutId: 0 })
    expect(personalRecord([])).toBeNull()
  })
})

describe('streaks and dates', () => {
  const today = '2026-11-05'
  it('counts consecutive trained planned days and ignores unplanned rest days', () => {
    const thursday = weekday(today)
    expect(thursday).toBe(4)
    expect(computeStreak(['2026-11-03', '2026-11-04'], [2, 3, 4], today)).toBe(2)
    expect(computeStreak(['2026-11-03', '2026-11-05'], [2, 3, 4], today)).toBe(1)
    expect(computeStreak(['2026-11-03', '2026-10-31'], [2, 6], today)).toBe(2)
    expect(computeStreak([], [1], today)).toBe(0)
    expect(nextPlannedDay(today, [4], false)).toBe(today)
    expect(nextPlannedDay(today, [4], true)).toBe('2026-11-12')
    expect(nextPlannedDay(today, [], false)).toBeNull()
  })

  it('handles quiet hours across midnight and time zones', () => {
    expect(isInQuietHours(23 * 60, '22:00', '07:00')).toBe(true)
    expect(isInQuietHours(6 * 60, '22:00', '07:00')).toBe(true)
    expect(isInQuietHours(12 * 60, '22:00', '07:00')).toBe(false)
    expect(isInQuietHours(13 * 60, '12:00', '14:00')).toBe(true)
    expect(isInQuietHours(13 * 60, '12:00', '12:00')).toBe(false)
    expect(minutesUntil(23 * 60, '07:00')).toBe(8 * 60)
    expect(addDays('2026-12-31', 1)).toBe('2027-01-01')
    expect(localDate(new Date('2026-11-05T23:30:00Z'), 'Europe/Paris')).toBe('2026-11-06')
  })
})

describe('buddy compatibility', () => {
  it('scores goal, level, shared days and gym', () => {
    const me = { goal: 'get_stronger', experience: 'beginner', training_days: [1, 3], gym: 'Fitness Park ' }
    expect(compatibility(me, { ...me, gym: 'fitness park' })).toMatchObject({ score: 10, percent: 100 })
    expect(compatibility(me, { goal: 'lose_fat', experience: 'advanced', training_days: [0], gym: 'Other' })).toMatchObject({ score: 0, percent: 0 })
    expect(compatibility(me, { ...me, experience: 'intermediate', training_days: [3] }).matches).toEqual({ sameGoal: true, sameLevel: false, sharedDays: 1, sameGym: true })
  })
})
