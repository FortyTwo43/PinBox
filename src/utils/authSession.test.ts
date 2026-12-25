import { describe, expect, it } from 'vitest'
import type { Session } from '@supabase/supabase-js'
import { isSameSession } from './authSession'

function makeSession(overrides?: Partial<Session>): Session {
  return {
    access_token: 'token-1',
    refresh_token: 'refresh-1',
    expires_in: 3600,
    token_type: 'bearer',
    user: {
      id: 'user-1',
      email: 'test@example.com',
      updated_at: '2026-12-24T10:00:00.000Z',
      app_metadata: {},
      user_metadata: {},
      aud: 'authenticated',
      created_at: '2026-12-01T10:00:00.000Z',
    },
    ...overrides,
  }
}

describe('isSameSession', () => {
  it('returns true for cloned sessions emitted on browser tab focus', () => {
    const prev = makeSession()
    const cloned = makeSession()
    expect(isSameSession(prev, cloned)).toBe(true)
  })

  it('returns false when the access token refreshes or user changes', () => {
    const prev = makeSession()
    const refreshed = makeSession({ access_token: 'token-2' })
    expect(isSameSession(prev, refreshed)).toBe(false)
    expect(isSameSession(prev, null)).toBe(false)
    expect(isSameSession(null, prev)).toBe(false)
  })
})
