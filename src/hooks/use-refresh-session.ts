// src/hooks/use-refresh-session.ts
// Imperative session-refresh call (POST /auth/refresh). Not a React hook: it runs both on
// app boot and from the api-client's 401 refresh seam (outside React), so it's a plain
// async function in the hooks layer (the sanctioned API boundary). Refresh tokens are
// single-use/rotated, so callers must store BOTH returned tokens.
import { apiClient } from '@/lib/api-client'
import { toApiError } from '@/lib/api-error'
import type { AuthTokens } from '@/types/domain.types'

export async function refreshSession(refreshToken: string): Promise<AuthTokens> {
  const { data, error } = await apiClient.POST('/api/v1/auth/refresh', {
    body: { refresh_token: refreshToken },
  })
  if (error) throw toApiError(error, 'Session expired')
  return data.data
}
