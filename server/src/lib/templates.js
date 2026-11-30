// Pure helpers for workout templates (no database access).

// Turns the joined rows (template x exercises) into template objects, keeping the row order.
export function groupTemplateRows (rows) {
  const map = new Map()
  for (const r of rows) {
    if (!map.has(r.id)) map.set(r.id, { id: r.id, name: r.name, createdAt: r.created_at, exercises: [] })
    if (r.exercise_id) {
      map.get(r.id).exercises.push({
        exerciseId: r.exercise_id,
        name: r.exercise_name,
        nameFr: r.name_fr,
        muscleGroup: r.muscle_group,
        targetSets: r.target_sets,
        archived: r.archived
      })
    }
  }
  return [...map.values()]
}

export const copyName = (name) => `${name} (copy)`.slice(0, 60)

// One template item per exercise of a finished workout; the target is the number of sets done (1 to 20).
export const itemsFromSetCounts = (rows) =>
  rows.map((r) => ({ exerciseId: r.exercise_id, targetSets: Math.min(Math.max(r.sets, 1), 20) }))
