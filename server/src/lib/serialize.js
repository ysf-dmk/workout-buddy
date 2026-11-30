// Mongoose documents or lean objects of the `users` collection.
export const publicUser = (u) => ({
  id: String(u.id ?? u._id),
  email: u.email,
  displayName: u.displayName,
  role: u.role,
  status: u.status,
  locale: u.locale,
  units: u.units,
  timezone: u.timezone,
  ...(u.createdAt && { createdAt: u.createdAt })
})

export function profileOut (p) {
  if (!p) return null
  return {
    goal: p.goal,
    experience: p.experience,
    trainingDays: p.trainingDays,
    gym: p.gym,
    buddyOptIn: p.buddyOptIn,
    calorieTarget: p.calorieTarget ?? null,
    updatedAt: p.updatedAt
  }
}

export const exerciseOut = (e) => ({
  id: e.id,
  name: e.name,
  nameFr: e.name_fr,
  description: e.description,
  descriptionFr: e.description_fr,
  muscleGroup: e.muscle_group,
  equipment: e.equipment,
  videoUrl: e.video_url,
  archived: e.archived
})

export const mealOut = (m) => ({
  id: m.id,
  foodName: m.food_name,
  quantityG: m.quantity_g,
  calories: m.calories,
  proteinG: m.protein_g,
  carbsG: m.carbs_g,
  fatG: m.fat_g,
  eatenAt: m.eaten_at
})
