export const publicUser = (u) => ({
  id: u.id,
  email: u.email,
  displayName: u.display_name,
  role: u.role,
  status: u.status,
  locale: u.locale,
  units: u.units,
  timezone: u.timezone,
  ...(u.created_at && { createdAt: u.created_at })
})

export const profileOut = (p) => p && ({
  goal: p.goal,
  experience: p.experience,
  trainingDays: p.training_days,
  gym: p.gym,
  buddyOptIn: p.buddy_opt_in,
  calorieTarget: p.calorie_target,
  updatedAt: p.updated_at
})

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
