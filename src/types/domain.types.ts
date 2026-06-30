// src/types/domain.types.ts
// Frontend-only domain types — view models, UI enums, and shapes that have no backend
// equivalent. Anything derived from the API belongs in the READ-ONLY api.generated.ts;
// import those via `components['schemas'][...]` rather than re-declaring them here.
import type { components } from '@/types/api.generated'

/** The authenticated user — backend `UserResponse` (id, email, name, status, is_platform_admin). */
export type CurrentUser = components['schemas']['UserResponse']

/** Access + refresh token pair from login/refresh — backend `TokenResponse`. */
export type AuthTokens = components['schemas']['TokenResponse']
