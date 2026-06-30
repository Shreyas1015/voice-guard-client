import { describe, it, expect } from 'vitest'
import { renderHook, waitFor, act } from '@testing-library/react'
import { http, HttpResponse } from 'msw'
import { server } from '../../mocks/server'
import { createWrapper } from '../../utils/create-wrapper'
import { useRegister } from '@/hooks/use-register'

const API = 'http://localhost:8000'

describe('useRegister', () => {
  it('returns the created user on success', async () => {
    const { result } = renderHook(() => useRegister(), { wrapper: createWrapper() })
    await act(async () => {
      result.current.mutate({ email: 'new@example.com', password: 'password123', name: 'New User' })
    })
    await waitFor(() => expect(result.current.isSuccess).toBe(true))
    expect(result.current.data?.email).toBe('agent@example.com')
  })

  it('errors when the email is already registered', async () => {
    server.use(
      http.post(`${API}/api/v1/auth/register`, () =>
        HttpResponse.json(
          { error: { code: 'conflict', message: 'Email already registered' } },
          {
            status: 422,
          }
        )
      )
    )
    const { result } = renderHook(() => useRegister(), { wrapper: createWrapper() })
    await act(async () => {
      result.current.mutate({ email: 'dupe@example.com', password: 'password123', name: 'Dupe' })
    })
    await waitFor(() => expect(result.current.isError).toBe(true))
    expect(result.current.error?.message).toBe('Email already registered')
  })
})
