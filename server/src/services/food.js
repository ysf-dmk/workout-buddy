import { config } from '../config.js'
import { HttpError } from '../lib/http.js'

const num = (v) => (typeof v === 'number' && Number.isFinite(v) ? Math.round(v * 10) / 10 : Number.isFinite(Number(v)) ? Math.round(Number(v) * 10) / 10 : 0)

export async function searchFoods (term, locale = 'en', { fetchImpl = fetch, timeoutMs = 8000 } = {}) {
  const url = new URL('/cgi/search.pl', process.env.FOOD_API_URL || config.foodApiUrl)
  url.search = new URLSearchParams({
    search_terms: term,
    search_simple: '1',
    action: 'process',
    json: '1',
    page_size: '25',
    lc: locale,
    fields: 'code,product_name,product_name_en,product_name_fr,brands,nutriments'
  }).toString()
  let response
  try {
    response = await fetchImpl(url, { headers: { 'User-Agent': 'WorkoutBuddy/1.0 (student project)' }, signal: AbortSignal.timeout(timeoutMs) })
  } catch {
    throw new HttpError(503, 'The food database is unavailable right now. Try again later or add the food manually.')
  }
  if (!response.ok) throw new HttpError(503, 'The food database is unavailable right now. Try again later or add the food manually.')
  const body = await response.json().catch(() => ({}))
  return (body.products || [])
    .map((p) => {
      const n = p.nutriments || {}
      const kcal = n['energy-kcal_100g'] ?? (n.energy_100g ? n.energy_100g / 4.184 : undefined)
      const name = (locale === 'fr' ? p.product_name_fr : p.product_name_en) || p.product_name
      if (!name || kcal === undefined) return null
      return {
        code: p.code,
        name: name.trim(),
        brand: p.brands ? String(p.brands).split(',')[0].trim() : null,
        per100g: { calories: Math.round(Number(kcal)), proteinG: num(n.proteins_100g), carbsG: num(n.carbohydrates_100g), fatG: num(n.fat_100g) }
      }
    })
    .filter(Boolean)
}
