import { describe, it, expect } from 'vitest'
import { roleFor, timezoneFor, validTimezone } from '../../src/lib/accounts.js'

describe('accounts helpers', () => {
  it('validates time zones', () => {
    expect(validTimezone('Europe/Paris')).toBe(true)
    expect(validTimezone('Mars/Base')).toBe(false)
  })

  it('gives the admin role only to ADMIN_EMAIL, case-insensitively', () => {
    expect(roleFor('boss@test.dev', 'Boss@Test.dev')).toBe('admin')
    expect(roleFor('other@test.dev', 'boss@test.dev')).toBe('user')
    expect(roleFor('boss@test.dev', undefined)).toBe('user')
  })

  it('falls back to Europe/Paris for a missing or invalid time zone', () => {
    expect(timezoneFor('Africa/Tunis')).toBe('Africa/Tunis')
    expect(timezoneFor('Nope/Nope')).toBe('Europe/Paris')
    expect(timezoneFor(undefined)).toBe('Europe/Paris')
  })
})
