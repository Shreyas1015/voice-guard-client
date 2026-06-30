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

// 401 silent-refresh seam. Dependency injection so @/lib never imports @/features: the
// auth feature registers a handler that refreshes the session and resolves `true` on
// success. On a 401 the middleware calls it, then retries the original request ONCE.
type RefreshHandler = () => Promise<boolean>
let refreshHandler: RefreshHandler | null = null

export function registerAuthRefresh(handler: RefreshHandler | null): void {
  refreshHandler = handler
}

// Marks a request that has already been retried after a refresh — prevents a refresh loop.
const RETRY_HEADER = 'x-vg-retry'

// The auth endpoints must never trigger a refresh-on-401 (a failed login IS a 401).
function isAuthEndpoint(url: string): boolean {
  return url.includes('/auth/')
}

// Lazy fetch so MSW can intercept in tests — openapi-fetch binds globalThis.fetch at
// client-creation time (before MSW patches it in beforeAll); a direct reference would
// capture the un-patched fetch and hit the real network.
const lazyFetch: typeof fetch = (...args) => globalThis.fetch(...args)

const authMiddleware: Middleware = {
  async onRequest({ request }) {
    if (accessToken) {
      request.headers.set('Authorization', `Bearer ${accessToken}`)
    }
    return request
  },
  async onResponse({ request, response }) {
    if (response.status !== 401) return response
    // No refresh for the auth endpoints themselves, and never loop: a request already
    // carrying the retry marker is returned as-is.
    if (isAuthEndpoint(request.url) || request.headers.get(RETRY_HEADER) === '1') {
      return response
    }
    if (!refreshHandler) return response
    const refreshed = await refreshHandler()
    if (!refreshed) return response
    // Retry once with the fresh token. Reconstructing the request can throw if its body
    // was already consumed (a mutation) — fall back to the original 401 rather than crash.
    try {
      const retried = new Request(request, { headers: new Headers(request.headers) })
      retried.headers.set('Authorization', `Bearer ${accessToken}`)
      retried.headers.set(RETRY_HEADER, '1')
      return await lazyFetch(retried)
    } catch {
      return response
    }
  },
}

export const apiClient = createClient<paths>({
  baseUrl: env.NEXT_PUBLIC_API_URL,
  fetch: lazyFetch,
})

apiClient.use(authMiddleware)
