import { http, HttpResponse } from 'msw'

// MSW request handlers. Add one per endpoint as hooks are built; individual tests can
// override these for error/edge cases with `server.use(...)`. The base URL matches the
// api-client (NEXT_PUBLIC_API_URL, set to http://localhost:8000 in vitest.config.ts).
const API = 'http://localhost:8000'

// Wrap a payload in the backend's SuccessEnvelope { ok, data, meta } shape.
function envelope<T>(data: T) {
  return { ok: true, data, meta: { request_id: 'test-request', timestamp: '2026-06-30T00:00:00Z' } }
}

export const testUser = {
  id: '00000000-0000-0000-0000-000000000001',
  email: 'agent@example.com',
  name: 'Test Agent',
  status: 'ACTIVE',
  is_platform_admin: false,
}

export const testTokens = {
  access_token: 'access-token-123',
  refresh_token: 'refresh-token-123',
  token_type: 'bearer',
  expires_in: 900,
}

export const handlers = [
  http.get(`${API}/v1/health`, () => HttpResponse.json({ status: 'ok' })),
  http.post(`${API}/api/v1/auth/login`, () => HttpResponse.json(envelope(testTokens))),
  http.post(`${API}/api/v1/auth/register`, () =>
    HttpResponse.json(envelope(testUser), { status: 201 })
  ),
  http.post(`${API}/api/v1/auth/refresh`, () => HttpResponse.json(envelope(testTokens))),
  http.post(`${API}/api/v1/auth/logout`, () => HttpResponse.json(envelope({ revoked: true }))),
  http.get(`${API}/api/v1/users/me`, () => HttpResponse.json(envelope(testUser))),
]
