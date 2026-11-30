import { describe, it, expect } from 'vitest'
import { onUserDeleted, runUserCleanup } from '../../src/lib/userCleanup.js'

describe('user cleanup registry', () => {
  it('runs every registered handler with the user id, in order', async () => {
    const calls = []
    onUserDeleted(async (id) => calls.push(['a', id]))
    onUserDeleted((id) => calls.push(['b', id]))
    await runUserCleanup('u1')
    expect(calls).toEqual([['a', 'u1'], ['b', 'u1']])
  })
})
