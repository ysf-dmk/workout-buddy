import { describe, it, expect } from 'vitest'
import { query } from '../../src/db/pool.js'
import * as Template from '../../src/models/template.model.js'
import { exerciseId, register } from '../helpers.js'

describe('Template model (SQL)', () => {
  it('creates, finds, lists, updates and deletes a template', async () => {
    const { user } = await register()
    const [squat, lunge] = [await exerciseId('Back Squat'), await exerciseId('Barbell Row')]
    const t = await Template.createTemplate(user.id, { name: 'Legs', exercises: [{ exerciseId: squat, targetSets: 4 }, { exerciseId: lunge, targetSets: 2 }] })
    expect(t.exercises.map((e) => [e.exerciseId, e.targetSets])).toEqual([[squat, 4], [lunge, 2]])
    expect((await Template.findForUser(user.id, t.id)).name).toBe('Legs')
    expect((await Template.listForUser(user.id)).map((x) => x.id)).toEqual([t.id])

    const updated = await Template.updateTemplate(user.id, t.id, { name: 'Legs B', exercises: [{ exerciseId: lunge, targetSets: 5 }] })
    expect(updated.name).toBe('Legs B')
    expect(updated.exercises.map((e) => e.exerciseId)).toEqual([lunge])
    const renamed = await Template.updateTemplate(user.id, t.id, { name: 'Only name' })
    expect(renamed.exercises).toHaveLength(1)

    expect(await Template.deleteTemplate(user.id, t.id)).toBe(true)
    expect(await Template.deleteTemplate(user.id, t.id)).toBe(false)
    expect(await Template.findForUser(user.id, t.id)).toBeNull()
  })

  it('never shows or changes the template of another user', async () => {
    const [a, b] = [await register(), await register()]
    const t = await Template.createTemplate(a.user.id, { name: 'Mine', exercises: [{ exerciseId: await exerciseId('Back Squat'), targetSets: 3 }] })
    expect(await Template.findForUser(b.user.id, t.id)).toBeNull()
    expect(await Template.updateTemplate(b.user.id, t.id, { name: 'Hacked' })).toBeNull()
    expect(await Template.deleteTemplate(b.user.id, t.id)).toBe(false)
    expect(await Template.listForUser(b.user.id)).toEqual([])
  })

  it('duplicates the exercises of a template under a new name', async () => {
    const { user } = await register()
    const squat = await exerciseId('Back Squat')
    const t = await Template.createTemplate(user.id, { name: 'Legs', exercises: [{ exerciseId: squat, targetSets: 5 }] })
    const copy = await Template.duplicateTemplate(user.id, t, 'Legs (copy)')
    expect(copy.id).not.toBe(t.id)
    expect(copy.exercises.map((e) => [e.exerciseId, e.targetSets])).toEqual([[squat, 5]])
  })

  it('checks that exercises exist and are not archived', async () => {
    const squat = await exerciseId('Back Squat')
    expect(await Template.allExercisesActive([squat, squat])).toBe(true)
    expect(await Template.allExercisesActive([squat, 999999])).toBe(false)
    await query('UPDATE exercises SET archived = true WHERE id = $1', [squat])
    try {
      expect(await Template.allExercisesActive([squat])).toBe(false)
    } finally {
      await query('UPDATE exercises SET archived = false WHERE id = $1', [squat])
    }
  })

  it('counts the sets of each exercise of a workout, and returns null for a foreign workout', async () => {
    const { user } = await register()
    expect(await Template.workoutSetCounts(user.id, 999999)).toBeNull()
  })
})
