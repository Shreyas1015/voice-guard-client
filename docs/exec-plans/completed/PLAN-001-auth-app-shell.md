# PLAN-001 — Auth & App Shell

**Status:** COMPLETE
**Spec:** docs/product-specs/ready/SPEC-001-auth-app-shell.md
**Created:** 2026-06-30
**Completed:** 2026-06-30

---

## Goal

Ship the walking skeleton: login/register → access token in memory → bearer-authed `GET /users/me`
through a TanStack Query hook → rendered inside a protected app shell, with logout, route guards,
and one-shot silent refresh — proving routing + auth + openapi-fetch + TanStack Query end-to-end.

---

## Pre-Build Step

Run `/api-sync` to ensure `src/types/api.generated.ts` is current. (It was generated from the
present `openapi.json` and the spec hasn't changed it; re-run only if `openapi.json` moved.)

---

## Key Design Notes (read before building — they cross layer boundaries)

- **Provider nesting (root layout):** `app/layout.tsx` → `<Providers>` (components: QueryClient) →
  `<AuthProvider>` (feature) → `{children}`. `AuthProvider` must be **inside** QueryClientProvider
  (it uses query/mutations) and wrap **both** route groups (the public `/login` needs auth context
  to redirect an already-signed-in user). Layouts may import `@/features` + `@/components` but **not**
  `@/hooks`/`@/store` (ESLint) — so the layout renders the feature provider, not hooks directly.
- **Token seam (the cookie-upgrade boundary):** `src/features/auth/token-store.ts` holds the access
  and refresh tokens in memory and is the ONLY place tokens are read/written. It calls the
  api-client's existing `setAccessToken` so the request middleware attaches the bearer. When the
  backend later issues the refresh token as an httpOnly cookie, only this module changes
  (memory → cookie).
- **401 silent-refresh seam (lib ↔ feature, no boundary break):** `src/lib/api-client.ts` gains an
  `onResponse` hook that, on `401`, calls an **injected** refresh handler then retries the request
  once. The handler is registered by `AuthProvider` via a new `registerAuthRefresh(fn)` export —
  dependency injection so `@/lib` never imports `@/features`. Guard against refresh-loops (don't
  retry the refresh call itself; at most one retry).
- **Envelope unwrap:** every hook returns `response.data.data` (the `SuccessEnvelope.data`), typed
  from `components['schemas'][...]`. Normalise errors through `toApiError` (`@/lib/api-error`).
- **Route groups:** `(auth)` = public (redirect authed → `/`), `(app)` = protected (redirect anon →
  `/login`, preserving intended path). Delete the default `src/app/page.tsx` — `/` is served by
  `src/app/(app)/page.tsx`.

---

## Layer Build Order

| #   | Layer    | Files                                                                                                                                                                                                                                                                                                                                            | Gate Focuses On                                                                        |
| --- | -------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ | -------------------------------------------------------------------------------------- |
| 1   | Types    | `src/types/domain.types.ts` — convenience aliases (`CurrentUser`, `AuthTokens`) re-exporting `components['schemas']['UserResponse'\|'TokenResponse']`                                                                                                                                                                                            | Zero non-type imports; no hand-mirrored API shapes (alias the generated)               |
| 2   | Lib      | `src/lib/api-client.ts` — add `onResponse` 401→inject-refresh→retry + `registerAuthRefresh()`; `src/lib/constants.ts` — `ROUTES` (`/login`,`/register`,`/`) + auth query keys                                                                                                                                                                    | No `@/features` import in lib; `process.env` stays out; one-retry guard                |
| 3   | Hooks    | `src/hooks/use-current-user.ts` (query `GET /users/me`); `src/hooks/use-login.ts`, `use-register.ts`, `use-logout.ts` (mutations); `src/hooks/use-refresh-session.ts` (imperative refresh call)                                                                                                                                                  | openapi-fetch only; unwrap `.data`; `toApiError`; stable query keys                    |
| 4   | Features | `src/features/auth/token-store.ts`; `src/features/auth/auth-provider.tsx` (`useAuthContext`, login/register/logout, boot-refresh, registers refresh handler, guard state); `src/features/auth/login-form.tsx`; `src/features/auth/register-form.tsx`; `src/features/auth/route-guard.tsx`; `src/features/shell/app-shell.tsx` (top bar + Logout) | Loading/error states; RHF+zod; a11y (labels, `role="alert"`); no tokens in web storage |
| 5   | App      | edit `src/app/layout.tsx` (nest `<AuthProvider>`); `src/app/(auth)/layout.tsx` + `(auth)/login/page.tsx` + `(auth)/register/page.tsx`; `src/app/(app)/layout.tsx` (guard + shell) + `(app)/page.tsx` (Home); **delete** `src/app/page.tsx`                                                                                                       | Pages render features only — no `@/hooks`/`@/store` in pages/layouts                   |
| 6   | Tests    | `tests/mocks/handlers.ts` (+auth endpoints); `tests/unit/hooks/*` (login/current-user/logout via MSW); `tests/unit/features/auth/*` (forms render + interaction + a11y, token-store pure); `tests/e2e/auth.spec.ts` (login→home→logout); wire `tests/e2e/helpers/auth.ts` to the real form                                                       | Coverage: hooks ≥80 %, features ≥70 %; E2E happy path green                            |

_(No Store layer: auth/session state lives in `AuthProvider` (React context) + TanStack Query, not
zustand. No new shared components required — shadcn `form/input/label/button/card/sonner` already in.)_

---

## Acceptance Criteria

- [x] Visiting a protected route while unauthenticated redirects to `/login`.
- [x] Submitting valid credentials on `/login` stores the access token in memory and lands on `/`.
- [x] After login, the api-client attaches `Authorization: Bearer <token>` and `GET /users/me`
      succeeds, rendering the user's name in the shell top bar.
- [x] Registering a new account then auto-logs-in and lands in the app.
- [x] Invalid login credentials show a generic inline error and do not leak field-level detail.
- [x] An expired access token triggers exactly one silent refresh+retry; a failed refresh clears the
      session and redirects to `/login`.
- [x] Logout clears the in-memory token, resets the api-client token, clears the query cache, and
      redirects to `/login` — even if the logout request fails.
- [x] Authenticated users visiting `/login` or `/register` are redirected to `/`.
- [x] No token or password is ever written to `localStorage`, `sessionStorage`, the URL, or logs.
- [x] All API access is via `src/hooks/` over the typed api-client; no `fetch()` in components; all
      types sourced from `api.generated.ts`.
- [x] Gate passes: typecheck + lint + format + coverage (hooks ≥80 %, features ≥70 %).

---

## Progress Log

### 2026-06-30 — Plan created

Sliced SPEC-001 into 6 layers (Types → Lib → Hooks → Features → App → Tests). Refresh-token storage
resolved upstream (memory-only v1 behind a cookie-ready `TokenStore` seam; see spec Decisions).

### 2026-06-30 — Layer 1 (Types) ✅

Added `CurrentUser` / `AuthTokens` aliases in `src/types/domain.types.ts` re-exporting the generated
`UserResponse` / `TokenResponse` (no hand-mirrored shapes). Gate PASS attempt 1 (0 ts/lint, 100%
coverage, 6/6 architecture tests). No ADR needed.

### 2026-06-30 — Layer 2 (Lib) ✅

`src/lib/api-client.ts`: added the 401 silent-refresh seam — `registerAuthRefresh(handler)`
(dependency injection so `@/lib` never imports `@/features`) + an `onResponse` hook that, on 401,
calls the injected handler and retries once (guards: skip `/auth/` endpoints, `x-vg-retry` marker to
prevent loops, try/catch fallback to the original 401 if a consumed body can't be re-cloned).
`src/lib/constants.ts`: added `ROUTES` + `REDIRECT_PARAM`. Query-key factories deferred to the hooks
layer (api-contract rule owns them) — justified deviation from the plan's wording. Gate PASS attempt

1. No ADR (pattern captured here).

### 2026-06-30 — Layer 3 (Hooks) ✅

Added `use-current-user.ts` (query + `authKeys` factory), `use-login.ts`, `use-register.ts`,
`use-logout.ts` (mutations), and `use-refresh-session.ts` (plain async `refreshSession`, callable
from the api-client 401 seam). All unwrap `SuccessEnvelope.data` and normalise errors via
`toApiError` (generic message on login failure — no field leak). **Deviation from plan:** the unit
tests and MSW auth handlers were co-located here, not deferred to Layer 6 — the coverage gate
enforces `src/hooks/**` ≥80 % continuously, so deferring would red-gate this layer. Layer 6 = E2E.
Gate PASS (34 tests, 100 % coverage). No ADR.

---

### 2026-06-30 — Layer 4 (Features) ✅

`src/features/auth/`: `token-store.ts` (in-memory token seam → `setAccessToken`),
`auth-provider.tsx` (`useAuthContext`; login/register/logout; boot-refresh; registers the 401
refresh seam; derives `loading|authenticated|anonymous`), `login-form.tsx` + `register-form.tsx`
(RHF + zodResolver, `z.email()`, accessible `role="alert"` errors, generic login error), and
`route-guard.tsx` (`RequireAuth`/`RequireAnon`). `src/features/shell/app-shell.tsx` (top bar +
Logout). Barrels added. **shadcn `form` CLI silently no-op'd**, so forms use RHF directly over
Input/Label/Button (compliant with components rule). **Refactor for `react-hooks/set-state-in-effect`:**
the disabled/error effect now only `clearTokens()` (status already derives to anonymous; the 401
path clears via the seam) — no setState in an effect. Gate PASS (54 tests; features 87/79/96/89
coverage). No ADR.

### 2026-06-30 — Layer 5 (App) ✅

Wired `AuthProvider` into `src/app/layout.tsx` (inside `<Providers>`). Added route groups:
`(auth)/layout.tsx` (`RequireAnon` + centred shell) with `login/page.tsx` + `register/page.tsx`
(cards rendering the feature forms; `LoginForm` wrapped in `<Suspense>` for `useSearchParams`), and
`(app)/layout.tsx` (`RequireAuth` + `AppShell`) with `(app)/page.tsx` (static Home). Deleted the
default `src/app/page.tsx` (route `/` now served by the `(app)` group). Pages render features/`@/lib`
only — no `@/hooks`/`@/store`. Gate PASS + `next build` green (4 routes prerender; React Compiler +
RSC + Suspense OK). Note: the build now needs `NEXT_PUBLIC_API_URL` (the provider chain imports
`env`); CI already sets it (ci.yml) and the gate injects it via vitest. No ADR.

### 2026-06-30 — Layer 6 (E2E) ✅ — PLAN COMPLETE

`tests/e2e/auth.spec.ts`: hermetic Playwright happy-path (stubs the backend via `page.route`),
driving the real UI — login → app shell → logout, anonymous→`/login` redirect, and the generic
invalid-credentials error. `playwright.config.ts` webServer now injects `NEXT_PUBLIC_API_URL`; the
existing `helpers/auth.ts` already matched the form. **The E2E caught a real security bug:** the
login form surfaced the backend's error message (account-enumeration leak) — fixed to always show a
fixed generic `Invalid email or password`; the unit test now asserts the backend reason never leaks.
Ran chromium locally: **3/3 e2e pass**; full gate green. All 6 layers + all acceptance criteria done.

## Decision Log

- **2026-06-30:** Forms built on react-hook-form directly (not the shadcn `Form` wrapper) — the
  shadcn CLI repeatedly failed to emit `components/ui/form.tsx`. RHF + zodResolver over the existing
  primitives meets the components rule (labels, `aria-describedby`, `role="alert"`) without
  hand-copying a large vendor file.
- **2026-06-30:** Test/code co-location — unit tests ship with their layer (3 & 4), not deferred to
  Layer 6, because the coverage gate is continuous. Layer 6 is E2E only.
