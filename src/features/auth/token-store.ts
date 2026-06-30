// src/features/auth/token-store.ts
// The single source of truth for auth tokens — held in memory only (NEVER web storage;
// see CLAUDE.md + SPEC-001 Decisions). This is the cookie-upgrade seam: when the backend
// issues the refresh token as an httpOnly cookie, ONLY this module changes (the access
// token stays in memory; the refresh token moves out of JS). It pushes the access token
// into the api-client so the request middleware can attach the bearer.
import { setAccessToken } from '@/lib/api-client'
import type { AuthTokens } from '@/types/domain.types'

let accessToken: string | null = null
let refreshToken: string | null = null

export function getAccessToken(): string | null {
  return accessToken
}

export function getRefreshToken(): string | null {
  return refreshToken
}

export function setTokens(tokens: AuthTokens): void {
  accessToken = tokens.access_token
  refreshToken = tokens.refresh_token
  setAccessToken(tokens.access_token)
}

export function clearTokens(): void {
  accessToken = null
  refreshToken = null
  setAccessToken(null)
}
