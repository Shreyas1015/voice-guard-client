// src/hooks/use-current-user.ts
// Loads the authenticated user (GET /users/me) and owns the auth query-key factory.
import { useQuery } from '@tanstack/react-query'
import { apiClient } from '@/lib/api-client'
import { toApiError } from '@/lib/api-error'
import type { CurrentUser } from '@/types/domain.types'

// ─── Query keys ─────────────────────────────────────────
// Centralised — never hard-code these strings in features/provider.
export const authKeys = {
  all: () => ['auth'] as const,
  currentUser: () => [...authKeys.all(), 'me'] as const,
}

// `enabled` lets the AuthProvider hold the query until a token is present, so an
// anonymous app doesn't fire a guaranteed-401 request on mount.
export function useCurrentUser(enabled = true) {
  return useQuery({
    queryKey: authKeys.currentUser(),
    queryFn: async (): Promise<CurrentUser> => {
      const { data, error } = await apiClient.GET('/api/v1/users/me')
      if (error) throw toApiError(error, 'Failed to load current user')
      return data.data
    },
    enabled,
    staleTime: 60_000,
    // The api-client already does one silent refresh+retry on 401; don't double up.
    retry: false,
  })
}
