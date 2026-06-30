// src/lib/constants.ts
// App-wide static constants. No process.env here (that belongs in env.ts) and no
// runtime/derived values — only literals shared across layers.

export const APP_NAME = 'VoiceGuard'

// Default TanStack Query staleness window (ms) — how long fetched data is considered
// fresh before a background refetch. Matches the QueryClient default in providers.tsx.
export const DEFAULT_STALE_TIME = 60 * 1000

// Default page size for paginated list requests.
export const DEFAULT_PAGE_SIZE = 20
