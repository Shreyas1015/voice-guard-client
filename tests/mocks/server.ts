import { setupServer } from 'msw/node'
import { handlers } from './handlers'

// Node MSW server used by Vitest (wired in tests/setup.ts: listen/reset/close).
export const server = setupServer(...handlers)
