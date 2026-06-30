// src/lib/api-client.ts
// The typed openapi-fetch client — the ONE place that talks HTTP to the backend. Hooks
// (src/hooks/) wrap this; features never call it directly. Types flow from the READ-ONLY
// contract in src/types/api.generated.ts.
import createClient, { type Middleware } from 'openapi-fetch'
import type { paths } from '@/types/api.generated'
import { env } from '@/lib/env'

// The access token lives in memory only (NEVER localStorage — see CLAUDE.md). The auth
// context registers the current token here so the request middleware can attach it,
// without the client needing to read React state directly.
let accessToken: string | null = null

export function setAccessToken(token: string | null): void {
  accessToken = token
}

const authMiddleware: Middleware = {
  async onRequest({ request }) {
    if (accessToken) {
      request.headers.set('Authorization', `Bearer ${accessToken}`)
    }
    return request
  },
}

export const apiClient = createClient<paths>({
  baseUrl: env.NEXT_PUBLIC_API_URL,
  // REQUIRED: lazy fetch so MSW can intercept in tests. openapi-fetch binds
  // globalThis.fetch at creation time (before MSW patches it in beforeAll), so a direct
  // reference would capture the un-patched fetch and hit the real network.
  fetch: (...args) => globalThis.fetch(...args),
})

apiClient.use(authMiddleware)
