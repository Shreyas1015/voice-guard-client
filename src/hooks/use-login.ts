// src/hooks/use-login.ts
// Login mutation (POST /auth/login) → returns the access + refresh token pair.
import { useMutation } from '@tanstack/react-query'
import { apiClient } from '@/lib/api-client'
import { toApiError } from '@/lib/api-error'
import type { components } from '@/types/api.generated'
import type { AuthTokens } from '@/types/domain.types'

type LoginInput = components['schemas']['LoginInput']

export function useLogin() {
  return useMutation({
    mutationFn: async (body: LoginInput): Promise<AuthTokens> => {
      const { data, error } = await apiClient.POST('/api/v1/auth/login', { body })
      // Generic message — the form must not leak which credential was wrong.
      if (error) throw toApiError(error, 'Invalid email or password')
      return data.data
    },
  })
}
