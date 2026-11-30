import { idParam, notFound, parse } from '../lib/http.js'
import { resolveDate, totals, weekSeries } from '../lib/nutrition.js'
import { mealOut } from '../lib/serialize.js'
import { addDays } from '../lib/time.js'
import * as Meal from '../models/meal.model.js'
import * as Profile from '../models/profile.model.js'
import { searchFoods } from '../services/food.js'
import { foodSearchSchema, mealSchema, mealUpdateSchema } from '../validators/meal.js'

export async function searchFood (req, res, next) {
  try {
    const { q } = parse(foodSearchSchema, { q: String(req.query.q || '') })
    res.json(await searchFoods(q, req.user.locale))
  } catch (err) {
    next(err)
  }
}

export async function getDay (req, res, next) {
  try {
    const day = resolveDate(req.query.date, req.user.timezone)
    const [meals, profile] = await Promise.all([
      Meal.listOnDay(req.user.id, req.user.timezone, day),
      Profile.findByUserId(req.user.id)
    ])
    res.json({ date: day, target: profile?.calorie_target ?? null, totals: totals(meals), meals: meals.map(mealOut) })
  } catch (err) {
    next(err)
  }
}

export async function getWeek (req, res, next) {
  try {
    const end = resolveDate(req.query.end, req.user.timezone)
    res.json(weekSeries(await Meal.caloriesByDay(req.user.id, req.user.timezone, addDays(end, -6), end), end))
  } catch (err) {
    next(err)
  }
}

export async function listMeals (req, res, next) {
  try {
    const day = resolveDate(req.query.date, req.user.timezone)
    res.json((await Meal.listOnDay(req.user.id, req.user.timezone, day)).map(mealOut))
  } catch (err) {
    next(err)
  }
}

export async function getMeal (req, res, next) {
  try {
    const meal = await Meal.findForUser(req.user.id, idParam(req.params.id))
    if (!meal) throw notFound('Meal')
    res.json(mealOut(meal))
  } catch (err) {
    next(err)
  }
}

export async function createMeal (req, res, next) {
  try {
    res.status(201).json(mealOut(await Meal.createMeal(req.user.id, parse(mealSchema, req.body))))
  } catch (err) {
    next(err)
  }
}

export async function updateMeal (req, res, next) {
  try {
    const meal = await Meal.updateMeal(req.user.id, idParam(req.params.id), parse(mealUpdateSchema, req.body))
    if (!meal) throw notFound('Meal')
    res.json(mealOut(meal))
  } catch (err) {
    next(err)
  }
}

export async function deleteMeal (req, res, next) {
  try {
    if (!(await Meal.deleteMeal(req.user.id, idParam(req.params.id)))) throw notFound('Meal')
    res.status(204).end()
  } catch (err) {
    next(err)
  }
}
