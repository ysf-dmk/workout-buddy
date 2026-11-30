import { describe, it, expect } from 'vitest'
import { api, PROFILE, register } from '../helpers.js'

describe('Training profile', () => {
  it('returns 404 before the profile exists, then creates it with 201 and updates it with 200', async () => {
    const { token } = await register()
    expect((await api(token).get('/api/profile')).status).toBe(404)

    const created = await api(token).put('/api/profile').send({
      ...PROFILE,
      trainingDays: [5, 1, 3, 1]
    })

    expect(created.status).toBe(201)
    expect(created.body.trainingDays).toEqual([1, 3, 5])

    const updated = await api(token).put('/api/profile').send({
      ...PROFILE,
      goal: 'lose_fat',
      gym: 'Home'
    })

    expect(updated.status).toBe(200)
    expect(updated.body).toMatchObject({ goal: 'lose_fat', gym: 'Home' })
    expect((await api(token).get('/api/me')).body.profile.goal).toBe('lose_fat')
  })

  it('requires goal, level, at least one day and a gym', async () => {
    const { token } = await register()
    const res = await api(token).put('/api/profile').send({
      goal: 'fly',
      trainingDays: [],
      gym: ''
    })

    expect(res.status).toBe(400)
    expect(res.body.details.map((d) => d.field)).toEqual(
      expect.arrayContaining(['goal', 'experience', 'trainingDays', 'gym'])
    )
  })
})
