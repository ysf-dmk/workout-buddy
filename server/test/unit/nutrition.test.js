import { describe, it, expect } from 'vitest'
import { resolveDate, totals, weekSeries } from '../../src/lib/nutrition.js'

describe('nutrition helpers', () => {
  it('accepts a YYYY-MM-DD date, defaults to today and refuses anything else', () => {
    expect(resolveDate('2026-11-05', 'Europe/Paris')).toBe('2026-11-05')
    expect(resolveDate(undefined, 'Europe/Paris')).toMatch(/^\d{4}-\d{2}-\d{2}$/)
    expect(() => resolveDate('05/11/2026', 'Europe/Paris')).toThrow('Use a date like 2026-11-05')
  })

  it('adds meals up and rounds macros to one decimal', () => {
    expect(totals([])).toEqual({ calories: 0, proteinG: 0, carbsG: 0, fatG: 0 })
    const meals = [{ calories: 100, protein_g: 0.1, carbs_g: 10, fat_g: 1.25 }, { calories: 250, protein_g: 0.2, carbs_g: 5.5, fat_g: 2 }]
    expect(totals(meals)).toEqual({ calories: 350, proteinG: 0.3, carbsG: 15.5, fatG: 3.3 })
  })

  it('builds the 7 days ending on the given date, with zeros for empty days', () => {
    const week = weekSeries([{ day: '2026-11-05', calories: 900 }, { day: '2026-11-01', calories: 400 }], '2026-11-05')
    expect(week).toHaveLength(7)
    expect(week[0]).toEqual({ date: '2026-10-30', calories: 0 })
    expect(week[2]).toEqual({ date: '2026-11-01', calories: 400 })
    expect(week[6]).toEqual({ date: '2026-11-05', calories: 900 })
  })
})
