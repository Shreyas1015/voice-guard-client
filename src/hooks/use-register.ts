// src/hooks/use-register.ts
// Register mutation (POST /auth/register) → returns the new user. NOTE: register does NOT
// issue tokens; the caller follows a success with a login to obtain a session.
import { useMutation } from '@tanstack/react-query'
import { apiClient } from '@/lib/api-client'
import { toApiError } from '@/lib/api-error'
import type { components } from '@/types/api.generated'
import type { CurrentUser } from '@/types/domain.types'

type RegisterInput = components['schemas']['RegisterInput']

export function useRegister() {
  return useMutation({
    mutationFn: async (body: RegisterInput): Promise<CurrentUser> => {
      const { data, error } = await apiClient.POST('/api/v1/auth/register', { body })
      if (error) throw toApiError(error, 'Could not create account')
      return data.data
    },
  })
}
