import { describe, it, expect } from 'vitest'
import { renderHook, waitFor } from '@testing-library/react'
import { http, HttpResponse } from 'msw'
import { server } from '../../mocks/server'
import { createWrapper } from '../../utils/create-wrapper'
import { useCurrentUser, authKeys } from '@/hooks/use-current-user'

const API = 'http://localhost:8000'

describe('authKeys', () => {
  it('builds stable, hierarchical keys', () => {
    expect(authKeys.all()).toEqual(['auth'])
    expect(authKeys.currentUser()).toEqual(['auth', 'me'])
  })
})

describe('useCurrentUser', () => {
  it('returns the unwrapped user on success', async () => {
    const { result } = renderHook(() => useCurrentUser(), { wrapper: createWrapper() })
    await waitFor(() => expect(result.current.isSuccess).toBe(true))
    expect(result.current.data?.email).toBe('agent@example.com')
    expect(result.current.data?.name).toBe('Test Agent')
  })

  it('throws a normalized error on failure', async () => {
    server.use(
      http.get(`${API}/api/v1/users/me`, () =>
        HttpResponse.json(
          { error: { code: 'unauthorized', message: 'Not authenticated' } },
          {
            status: 401,
          }
        )
      )
    )
    const { result } = renderHook(() => useCurrentUser(), { wrapper: createWrapper() })
    await waitFor(() => expect(result.current.isError).toBe(true))
    expect(result.current.error?.message).toBe('Not authenticated')
  })

  it('stays idle when disabled', () => {
    const { result } = renderHook(() => useCurrentUser(false), { wrapper: createWrapper() })
    expect(result.current.fetchStatus).toBe('idle')
    expect(result.current.data).toBeUndefined()
  })
})
