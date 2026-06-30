import { describe, it, expect, beforeEach } from 'vitest'
import {
  getAccessToken,
  getRefreshToken,
  setTokens,
  clearTokens,
} from '@/features/auth/token-store'

const tokens = {
  access_token: 'a-token',
  refresh_token: 'r-token',
  token_type: 'bearer',
  expires_in: 900,
}

describe('token-store', () => {
  beforeEach(() => clearTokens())

  it('starts empty', () => {
    expect(getAccessToken()).toBeNull()
    expect(getRefreshToken()).toBeNull()
  })

  it('stores both tokens', () => {
    setTokens(tokens)
    expect(getAccessToken()).toBe('a-token')
    expect(getRefreshToken()).toBe('r-token')
  })

  it('clears both tokens', () => {
    setTokens(tokens)
    clearTokens()
    expect(getAccessToken()).toBeNull()
    expect(getRefreshToken()).toBeNull()
  })
})
