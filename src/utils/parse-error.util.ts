// src/utils/parse-error.util.ts
// Safely extract a human-readable message from an unknown thrown value. Dependency-free
// (the utils layer cannot import @/lib, so it does not special-case ApiError — ApiError
// extends Error and is handled by the Error branch). 100% tested.

export function parseError(error: unknown, fallback = 'Something went wrong'): string {
  if (error instanceof Error) return error.message
  if (typeof error === 'string') return error
  if (error && typeof error === 'object' && 'message' in error) {
    const message = (error as { message?: unknown }).message
    if (typeof message === 'string') return message
  }
  return fallback
}
