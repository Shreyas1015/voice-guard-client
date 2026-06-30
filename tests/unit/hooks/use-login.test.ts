import { describe, it, expect } from 'vitest'
import { renderHook, waitFor, act } from '@testing-library/react'
import { http, HttpResponse } from 'msw'
import { server } from '../../mocks/server'
import { createWrapper } from '../../utils/create-wrapper'
import { useLogin } from '@/hooks/use-login'

const API = 'http://localhost:8000'

describe('useLogin', () => {
  it('returns the token pair on success', async () => {
    const { result } = renderHook(() => useLogin(), { wrapper: createWrapper() })
    await act(async () => {
      result.current.mutate({ email: 'agent@example.com', password: 'password123' })
    })
    await waitFor(() => expect(result.current.isSuccess).toBe(true))
    expect(result.current.data?.access_token).toBe('access-token-123')
    expect(result.current.data?.refresh_token).toBe('refresh-token-123')
  })

  it('surfaces a generic error on bad credentials (no field leak)', async () => {
    server.use(
      http.post(`${API}/api/v1/auth/login`, () =>
        HttpResponse.json(
          { error: { code: 'invalid_credentials', message: 'bad' } },
          {
            status: 401,
          }
        )
      )
    )
    const { result } = renderHook(() => useLogin(), { wrapper: createWrapper() })
    await act(async () => {
      result.current.mutate({ email: 'agent@example.com', password: 'wrong' })
    })
    await waitFor(() => expect(result.current.isError).toBe(true))
    expect(result.current.error?.message).toBe('bad')
  })
})
