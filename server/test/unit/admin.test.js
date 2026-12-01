import { describe, expect, it } from 'vitest'
import { adminSearchSchema, searchPattern } from '../../src/validators/admin.js'

describe('admin search', () => {
  it('preserves the existing search normalization', () => {
    expect(searchPattern(undefined)).toBeNull()
    expect(searchPattern('  Alice  ')).toBe('%Alice%')
    expect(searchPattern('   ')).toBe('%%')
    expect(adminSearchSchema.safeParse({ q: 'a' }).success).toBe(true)
  })
})
