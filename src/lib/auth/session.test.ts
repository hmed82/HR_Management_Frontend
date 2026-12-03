import { describe, expect, it } from 'vitest'
import { isExpired, type Session } from './session'

function session(expiresAt: number | null): Session {
  return {
    token: 'token',
    user: { id: 1, email: 'admin@hr.local', role: 'admin' },
    expiresAt,
  }
}

describe('isExpired', () => {
  it('treats a session without an expiry as valid', () => {
    expect(isExpired(session(null), 1_000)).toBe(false)
  })

  it('keeps a session valid before its expiry', () => {
    expect(isExpired(session(2_000), 1_000)).toBe(false)
  })

  it('expires a session at its expiry instant and after', () => {
    expect(isExpired(session(1_000), 1_000)).toBe(true)
    expect(isExpired(session(1_000), 2_000)).toBe(true)
  })
})
