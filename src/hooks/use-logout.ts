// src/hooks/use-logout.ts
// Logout mutation (POST /auth/logout) → best-effort server-side revocation of the
// refresh token. The caller clears the local session regardless of the outcome.
import { useMutation } from '@tanstack/react-query'
import { apiClient } from '@/lib/api-client'
import { toApiError } from '@/lib/api-error'
import type { components } from '@/types/api.generated'

type LogoutInput = components['schemas']['LogoutInput']

export function useLogout() {
  return useMutation({
    mutationFn: async (body: LogoutInput): Promise<Record<string, boolean>> => {
      const { data, error } = await apiClient.POST('/api/v1/auth/logout', { body })
      if (error) throw toApiError(error, 'Logout failed')
      return data.data
    },
  })
}
