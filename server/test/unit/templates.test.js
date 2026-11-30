import { describe, it, expect } from 'vitest'
import { copyName, groupTemplateRows, itemsFromSetCounts } from '../../src/lib/templates.js'

describe('template helpers', () => {
  it('groups joined rows into templates and keeps empty templates', () => {
    const rows = [
      { id: 2, name: 'Legs', created_at: 'b', exercise_id: 7, exercise_name: 'Back Squat', name_fr: 'Squat', muscle_group: 'legs', target_sets: 5, archived: false },
      { id: 2, name: 'Legs', created_at: 'b', exercise_id: 8, exercise_name: 'Lunge', name_fr: 'Fente', muscle_group: 'legs', target_sets: 3, archived: false },
      { id: 1, name: 'Empty', created_at: 'a', exercise_id: null }
    ]
    const [legs, empty] = groupTemplateRows(rows)
    expect(legs.exercises.map((e) => [e.exerciseId, e.targetSets])).toEqual([[7, 5], [8, 3]])
    expect(legs.exercises[0]).toMatchObject({ name: 'Back Squat', nameFr: 'Squat', muscleGroup: 'legs', archived: false })
    expect(empty).toEqual({ id: 1, name: 'Empty', createdAt: 'a', exercises: [] })
  })

  it('names a copy and trims it to 60 characters', () => {
    expect(copyName('Legs')).toBe('Legs (copy)')
    expect(copyName('x'.repeat(60))).toHaveLength(60)
  })

  it('uses the number of sets as target, between 1 and 20', () => {
    expect(itemsFromSetCounts([{ exercise_id: 1, sets: 0 }, { exercise_id: 2, sets: 4 }, { exercise_id: 3, sets: 40 }]))
      .toEqual([{ exerciseId: 1, targetSets: 1 }, { exerciseId: 2, targetSets: 4 }, { exerciseId: 3, targetSets: 20 }])
  })
})
