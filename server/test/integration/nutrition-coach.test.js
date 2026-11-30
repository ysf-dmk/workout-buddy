import http from 'node:http'
import { afterAll, beforeAll, describe, it, expect, vi } from 'vitest'
import { api, exerciseId, logWorkout, register, userWithProfile } from '../helpers.js'
import { buildContext, systemPrompt } from '../../src/services/coach.js'
import { query } from '../../src/db/pool.js'

let foodServer
let foodMode = 'ok'

beforeAll(async () => {
  foodServer = http.createServer((req, res) => {
    if (foodMode === 'down') { res.writeHead(502); return res.end() }
    res.writeHead(200, { 'content-type': 'application/json' })
    res.end(JSON.stringify({
      products: [
        { code: '1', product_name: 'Greek yogurt', product_name_fr: 'Yaourt grec', brands: 'Fage, Other', nutriments: { 'energy-kcal_100g': 97, proteins_100g: 9, carbohydrates_100g: 3.9, fat_100g: 5 } },
        { code: '2', product_name: 'Oats', nutriments: { energy_100g: 1550, proteins_100g: '13.2' } },
        { code: '3', product_name: 'No calories listed', nutriments: {} }
      ]
    }))
  })
  await new Promise((resolve) => foodServer.listen(0, resolve))
  process.env.FOOD_API_URL = `http://127.0.0.1:${foodServer.address().port}`
})

afterAll(() => {
  foodServer.close()
  delete process.env.FOOD_API_URL
})

describe('Nutrition', () => {
  it('searches the food database and maps calories per 100 g', async () => {
    const { token } = await register()
    const res = await api(token).get('/api/nutrition/search?q=yogurt')
    expect(res.status).toBe(200)
    expect(res.body).toHaveLength(2)
    expect(res.body[0]).toEqual({ code: '1', name: 'Greek yogurt', brand: 'Fage', per100g: { calories: 97, proteinG: 9, carbsG: 3.9, fatG: 5 } })
    expect(res.body[1].per100g.calories).toBe(370)
    expect((await api(token).get('/api/nutrition/search?q=a')).status).toBe(400)
  })

  it('shows a clear error when the food database is unavailable', async () => {
    const { token } = await register()
    foodMode = 'down'
    const res = await api(token).get('/api/nutrition/search?q=rice')
    foodMode = 'ok'
    expect(res.status).toBe(503)
    expect(res.body.error).toMatch(/unavailable/)
  })

  it('logs meals and adds them up into today\'s total', async () => {
    const { token } = await userWithProfile({ calorieTarget: 2200 })
    const c = api(token)
    const empty = await c.get('/api/nutrition/day')
    expect(empty.body).toMatchObject({ target: 2200, totals: { calories: 0 }, meals: [] })
    const m1 = await c.post('/api/meals').send({ foodName: 'Greek yogurt', quantityG: 200, calories: 194, proteinG: 18, carbsG: 7.8, fatG: 10 })
    expect(m1.status).toBe(201)
    expect(m1.body.eatenAt).toBeTruthy()
    await c.post('/api/meals').send({ foodName: 'Banana', quantityG: 120, calories: 107 })
    const day = await c.get('/api/nutrition/day')
    expect(day.body.totals).toEqual({ calories: 301, proteinG: 18, carbsG: 7.8, fatG: 10 })
    expect(day.body.meals).toHaveLength(2)
    const edited = await c.put(`/api/meals/${m1.body.id}`).send({ quantityG: 100, calories: 97 })
    expect(edited.body).toMatchObject({ quantityG: 100, calories: 97, proteinG: 18 })
    expect((await c.get(`/api/meals/${m1.body.id}`)).body.calories).toBe(97)
    expect((await c.get('/api/nutrition/day')).body.totals.calories).toBe(204)
    expect((await c.delete(`/api/meals/${m1.body.id}`)).status).toBe(204)
    expect((await c.get(`/api/meals/${m1.body.id}`)).status).toBe(404)
    expect((await c.put(`/api/meals/${m1.body.id}`).send({ calories: 1 })).status).toBe(404)
    expect((await c.delete(`/api/meals/${m1.body.id}`)).status).toBe(404)
    const week = await c.get('/api/nutrition/week')
    expect(week.body).toHaveLength(7)
    expect(week.body[6].calories).toBe(107)
    expect((await c.get('/api/nutrition/day?date=yesterday')).status).toBe(400)
    expect((await c.post('/api/meals').send({ foodName: '', quantityG: 0, calories: -1 })).status).toBe(400)
  })
})

describe('Meals list', () => {
  it('lists the meals of a day with GET /api/meals', async () => {
    const { token } = await register()
    const c = api(token)
    await c.post('/api/meals').send({ foodName: 'Rice', quantityG: 150, calories: 195 })
    await c.post('/api/meals').send({ foodName: 'Old meal', quantityG: 100, calories: 50, eatenAt: '2026-01-01T12:00:00Z' })
    const today = await c.get('/api/meals')
    expect(today.status).toBe(200)
    expect(today.body.map((m) => m.foodName)).toEqual(['Rice'])
    const old = await c.get('/api/meals?date=2026-01-01')
    expect(old.body.map((m) => m.foodName)).toEqual(['Old meal'])
  })

  it('returns 400 for a bad date on GET /api/meals', async () => {
    const { token } = await register()
    expect((await api(token).get('/api/meals?date=01-01-2026')).status).toBe(400)
  })
})

describe('AI coach', () => {
  it('returns 503 when no API key is configured', async () => {
    const { token } = await register()
    delete process.env.GEMINI_API_KEY
    const res = await api(token).post('/api/coach/messages').send({ content: 'Hi coach' })
    expect(res.status).toBe(503)
  })

  it('answers with the user data as context, stores the conversation and clears it', async () => {
    const { token, user } = await userWithProfile({ calorieTarget: 2500 }, { displayName: 'Joe' })
    await logWorkout(token, [[await exerciseId('Back Squat'), [[5, 100]]]])
    process.env.GEMINI_API_KEY = 'test-key'
    let sent
    const fetchMock = vi.fn(async (url, init) => {
      sent = { url, body: JSON.parse(init.body), headers: init.headers }
      return new Response(JSON.stringify({ candidates: [{ content: { parts: [{ text: 'Add 2.5 kg next time.' }] } }] }), { status: 200 })
    })
    vi.stubGlobal('fetch', fetchMock)
    const res = await api(token).post('/api/coach/messages').send({ content: 'How do I progress my squat?' })
    vi.unstubAllGlobals()
    delete process.env.GEMINI_API_KEY
    expect(res.status).toBe(201)
    expect(res.body.map((m) => m.role)).toEqual(['user', 'assistant'])
    expect(res.body[1].content).toBe('Add 2.5 kg next time.')
    expect(sent.headers['x-goog-api-key']).toBe('test-key')
    const system = sent.body.systemInstruction.parts[0].text
    expect(system).toContain('Back Squat 5x100kg')
    expect(system).toContain('2500 kcal')
    expect(sent.body.contents.at(-1)).toEqual({ role: 'user', parts: [{ text: 'How do I progress my squat?' }] })
    const history = await api(token).get('/api/coach/messages')
    expect(history.body).toHaveLength(2)
    expect((await api(token).delete('/api/coach/messages')).status).toBe(204)
    expect((await api(token).get('/api/coach/messages')).body).toEqual([])
    const { rows } = await query('SELECT count(*)::int AS n FROM coach_messages WHERE user_id = $1', [user.id])
    expect(rows[0].n).toBe(0)
  })

  it('handles an upstream rate limit and an empty answer', async () => {
    const { token } = await register()
    process.env.GEMINI_API_KEY = 'test-key'
    vi.stubGlobal('fetch', vi.fn(async () => new Response('{}', { status: 429 })))
    expect((await api(token).post('/api/coach/messages').send({ content: 'Hi' })).status).toBe(429)
    vi.stubGlobal('fetch', vi.fn(async () => new Response(JSON.stringify({ candidates: [] }), { status: 200 })))
    expect((await api(token).post('/api/coach/messages').send({ content: 'Hi' })).status).toBe(503)
    vi.stubGlobal('fetch', vi.fn(async () => { throw new Error('network') }))
    expect((await api(token).post('/api/coach/messages').send({ content: 'Hi' })).status).toBe(503)
    vi.stubGlobal('fetch', vi.fn(async () => new Response('{}', { status: 500 })))
    expect((await api(token).post('/api/coach/messages').send({ content: 'Hi' })).status).toBe(503)
    vi.unstubAllGlobals()
    delete process.env.GEMINI_API_KEY
    expect((await api(token).get('/api/coach/messages')).body).toEqual([])
  })

  it('builds a context for users without a profile and a French prompt', async () => {
    const { user } = await register({ displayName: 'Nouveau' })
    const { rows } = await query('SELECT * FROM users WHERE id = $1', [user.id])
    const context = await buildContext(rows[0])
    expect(context).toContain('No training profile yet.')
    expect(context).toContain('No workouts logged')
    expect(systemPrompt(context, 'fr')).toContain('Always answer in French.')
  })
})
