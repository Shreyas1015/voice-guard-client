import { describe, it, expect } from 'vitest'
import { http, HttpResponse } from 'msw'
import { server } from '../../mocks/server'
import { refreshSession } from '@/hooks/use-refresh-session'

const API = 'http://localhost:8000'

describe('refreshSession', () => {
  it('exchanges a refresh token for a fresh pair', async () => {
    const tokens = await refreshSession('refresh-token-123')
    expect(tokens.access_token).toBe('access-token-123')
    expect(tokens.refresh_token).toBe('refresh-token-123')
  })

  it('throws a normalized error on an invalid/expired refresh token', async () => {
    server.use(
      http.post(`${API}/api/v1/auth/refresh`, () =>
        HttpResponse.json(
          { error: { code: 'invalid', message: 'Invalid refresh token' } },
          {
            status: 401,
          }
        )
      )
    )
    await expect(refreshSession('expired')).rejects.toThrow('Invalid refresh token')
  })
})
