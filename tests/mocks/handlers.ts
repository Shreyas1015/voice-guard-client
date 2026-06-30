import { http, HttpResponse } from 'msw'

// MSW request handlers. Add one per endpoint as hooks are built; individual tests can
// override these for error/edge cases with `server.use(...)`. The base URL matches the
// api-client (NEXT_PUBLIC_API_URL, set to http://localhost:8000 in vitest.config.ts).
const API = 'http://localhost:8000'

export const handlers = [http.get(`${API}/v1/health`, () => HttpResponse.json({ status: 'ok' }))]
