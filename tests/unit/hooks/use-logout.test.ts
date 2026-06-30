import { describe, it, expect } from 'vitest'
import { renderHook, waitFor, act } from '@testing-library/react'
import { http, HttpResponse } from 'msw'
import { server } from '../../mocks/server'
import { createWrapper } from '../../utils/create-wrapper'
import { useLogout } from '@/hooks/use-logout'

const API = 'http://localhost:8000'

describe('useLogout', () => {
  it('resolves on successful revocation', async () => {
    const { result } = renderHook(() => useLogout(), { wrapper: createWrapper() })
    await act(async () => {
      result.current.mutate({ refresh_token: 'refresh-token-123' })
    })
    await waitFor(() => expect(result.current.isSuccess).toBe(true))
    expect(result.current.data).toEqual({ revoked: true })
  })

  it('surfaces an error when revocation fails', async () => {
    server.use(
      http.post(`${API}/api/v1/auth/logout`, () =>
        HttpResponse.json({ error: { code: 'server_error', message: 'down' } }, { status: 500 })
      )
    )
    const { result } = renderHook(() => useLogout(), { wrapper: createWrapper() })
    await act(async () => {
      result.current.mutate({ refresh_token: 'refresh-token-123' })
    })
    await waitFor(() => expect(result.current.isError).toBe(true))
  })
})
