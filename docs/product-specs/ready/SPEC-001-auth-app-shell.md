# SPEC-001 — Auth & App Shell

**Status:** SHIPPED
**Created:** 2026-06-30
**Plan:** PLAN-001
**Feature area:** Auth & Identity
**Implements (backend SPEC):** `auth/*` (register, login, refresh, logout), `users/me`
**Depends on:** — (walking skeleton — depends on nothing)

---

## Problem Statement

VoiceGuard is a multi-tenant, role-gated compliance product: every feature surface lives behind
authentication and an organization context. Before any screen can be built, the app needs a
working **auth boundary** and a minimal **authenticated shell** to hang everything off of.

This is the **walking skeleton** — the thinnest end-to-end slice that proves the whole stack wires
up: a login form → access token held in memory → the api-client attaching it as a bearer header →
a protected route fetching `GET /users/me` through a TanStack Query hook → rendering the user
inside an authenticated layout. It exists to de-risk routing + auth + openapi-fetch + TanStack
Query **once**, so every later spec composes a known-good foundation rather than re-litigating it.

## What We're Building

1. **Public auth screens** — Login and Register, built with react-hook-form + zod + shadcn/ui.
2. **An in-memory auth session** — an `AuthProvider` (feature layer) that holds the access token in
   memory, registers it with the api-client middleware (`setAccessToken`), exposes the current
   user, and drives login / logout / silent refresh.
3. **Route protection** — unauthenticated users hitting a protected route are redirected to
   `/login`; authenticated users hitting `/login` or `/register` are redirected into the app.
4. **A minimal authenticated shell** — a protected layout with a top bar showing the signed-in
   user's name + a Logout action, wrapping a placeholder Home page that renders `GET /users/me`.
   (Rich role-based navigation is **SPEC-002**, not here.)

## Screens / Views

| Screen    | Route       | Access        | Description                                                                    |
| --------- | ----------- | ------------- | ------------------------------------------------------------------------------ |
| Login     | `/login`    | Public only   | Email + password form → `POST /auth/login`; on success, redirect into the app. |
| Register  | `/register` | Public only   | Name + email + password form → `POST /auth/register`, then auto-login.         |
| App Shell | `(app)/*`   | Authenticated | Protected layout: top bar (app name, user name, Logout). Wraps all app routes. |
| Home      | `/`         | Authenticated | Landing inside the shell; renders the current user from `GET /users/me`.       |

> Routing uses App Router **route groups**: `(auth)` for the public screens, `(app)` for the
> protected shell. "Public only" screens bounce authenticated users to `/`; protected screens
> bounce anonymous users to `/login`.

## User Flows

**Flow A — Login**

1. User opens `/login`, enters email + password.
2. Client validates (zod) → calls the login mutation → `POST /api/v1/auth/login`.
3. On `200`: store `access_token` (+ `expires_in`) in the auth context memory, register it with the
   api-client, then redirect to `/` (or the originally-requested protected route).
4. On `422`/invalid credentials: show an inline form error; never reveal which field was wrong.

**Flow B — Register**

1. User opens `/register`, enters name + email + password (password ≥ 8 chars).
2. Client validates → register mutation → `POST /api/v1/auth/register` (returns the new `User`, **no
   tokens**).
3. On `201`: immediately run Flow A (auto-login with the same credentials) → land in the app.
4. On `422` (e.g. email already registered): inline error.

**Flow C — Authenticated render (the skeleton's proof)**

1. Authenticated user loads `/`. The protected layout mounts the `AuthProvider`.
2. `useCurrentUser()` issues `GET /api/v1/users/me` with the bearer token → unwraps `data` →
   renders the user's name in the top bar + Home.
3. While pending: skeleton placeholder. On error: see Flow E.

**Flow D — Logout**

1. User clicks Logout → logout mutation → `POST /api/v1/auth/logout` (sends the refresh token to
   revoke it).
2. Regardless of the call's outcome, clear the in-memory token, reset the api-client token to
   `null`, clear the query cache, and redirect to `/login`.

**Flow E — Token expiry / silent refresh**

1. A protected request returns `401` (expired access token).
2. The auth layer attempts `POST /api/v1/auth/refresh` with the refresh token → on success, swaps
   in the new access token and retries the original request once.
3. If refresh fails (or there is no refresh token, e.g. after a hard reload — see Out of Scope),
   clear the session and redirect to `/login`.

## API Endpoints Used

(All responses are wrapped in `SuccessEnvelope { ok, data, meta }`; hooks return `data`.)

| Method | Endpoint                | Request         | Response (`data`) | Used by             |
| ------ | ----------------------- | --------------- | ----------------- | ------------------- |
| POST   | `/api/v1/auth/register` | `RegisterInput` | `UserResponse`    | `useRegister`       |
| POST   | `/api/v1/auth/login`    | `LoginInput`    | `TokenResponse`   | `useLogin`          |
| POST   | `/api/v1/auth/refresh`  | `RefreshInput`  | `TokenResponse`   | auth layer (silent) |
| POST   | `/api/v1/auth/logout`   | `LogoutInput`   | `{ [str]: bool }` | `useLogout`         |
| GET    | `/api/v1/users/me`      | —               | `UserResponse`    | `useCurrentUser`    |

- `RegisterInput`: `email` (email), `password` (8–128), `name` (1–200).
- `LoginInput`: `email` (email), `password` (1–128).
- `TokenResponse`: `access_token`, `refresh_token`, `token_type="bearer"`, `expires_in` (seconds).
- `UserResponse`: `id`, `email`, `name`, `status` (`ACTIVE`/`DISABLED`), `is_platform_admin`.

> All API calls go through `src/hooks/` wrapping the typed api-client — never `fetch()` in a
> component. Types come from `@/types/api.generated` (`components['schemas'][...]`); none are
> hand-written.

## Business Rules (Frontend)

1. **Access token lives in memory only.** Held in React context (the `AuthProvider`), registered
   with the api-client via `setAccessToken`. **Never** `localStorage`/`sessionStorage` (CLAUDE.md).
2. **The token-aware layer is a _feature_, not a component.** `AuthProvider` imports the api-client
   (`@/lib`), which the components layer may not — so it lives in `src/features/auth/`. Mount order:
   `<Providers>` (QueryClient, components layer) → `<AuthProvider>` (feature) → app. The auth
   mutations/queries must be inside the QueryClientProvider.
3. **Register does not authenticate.** It returns a user with no tokens; the client must follow a
   successful register with a login to obtain a session.
4. **One silent refresh, then give up.** A `401` triggers at most one refresh+retry; a second
   failure ends the session. No infinite retry loops.
5. **Redirect rules.** Anonymous → protected route ⇒ `/login` (preserve intended path for
   post-login return). Authenticated → `/login` or `/register` ⇒ `/`.
6. **Logout is unconditional client-side.** Even if `POST /auth/logout` fails, the local session is
   cleared and the cache is reset. Server revocation is best-effort.
7. **Error messaging is generic on auth failure** — never disclose whether the email exists or which
   credential was wrong (anti-enumeration).
8. **Disabled users.** If `users/me` returns `status: DISABLED`, treat as unauthenticated (clear
   session, redirect to `/login` with a generic "account unavailable" message).
9. **Token access goes through a `TokenStore` seam.** The `AuthProvider` reads/writes tokens via a
   single small module (in-memory today) rather than touching storage inline. This is the seam that
   lets reload-persistence turn on when the backend issues the refresh token as an httpOnly cookie
   (see Decisions) without rewriting the auth flow. The access token TTL is 15 min and the refresh
   token TTL is 7 days; refresh tokens are single-use/rotated with reuse detection, so the client
   must replace BOTH tokens from every `login`/`refresh` response.
10. **Silent refresh on boot.** On app mount, the auth layer attempts one `POST /auth/refresh`
    before deciding the user is anonymous. Today the refresh source is the in-memory token (absent
    after a hard reload → anonymous → `/login`); once the httpOnly cookie ships, the cookie is sent
    automatically and the session is restored. The code path is identical either way.

## Non-Functional Requirements

- **Performance:** Login page is a lean public route (no heavy client bundle); the protected shell
  shows a skeleton within 100 ms of mount while `users/me` resolves.
- **Accessibility:** Forms use real `<label>`s (shadcn `Form`), inputs have validation messages
  wired to `aria-describedby`, the Logout control is a keyboard-focusable `<button>` with an
  accessible name, and error summaries are announced (`role="alert"`).
- **Security:** Tokens never touch web storage or the URL; passwords use `type="password"`,
  `autoComplete` set correctly (`current-password` / `new-password`); no token or PII is logged.
- **Responsive:** Auth screens are usable at 360 px width and up; the shell top bar collapses
  gracefully on mobile.

## Out of Scope (v1)

- **Role-based navigation & the org switcher** — SPEC-002.
- **The WebSocket alert client** — SPEC-003 (needs org context to scope the channel).
- **Session persistence across a hard reload** — deferred to the backend httpOnly-cookie change
  (see Decisions). v1 ships memory-only sessions; the `TokenStore` seam + boot-refresh make the
  upgrade a no-frontend-rework change.
- Password reset / forgot-password, email verification, SSO, MFA.
- Profile editing and the DPDPA export/erase flows — SPEC-011.

## Decisions

- **Refresh-token storage = httpOnly cookie (target) / memory-only (v1).** _Resolved 2026-06-30._
  The backend returns both tokens in the JSON body and rotates refresh tokens single-use with
  reuse detection (access TTL 15 min, refresh TTL 7 days). The best-for-product target is for the
  **backend to issue the refresh token as an `httpOnly; Secure; SameSite=Strict` cookie** so the
  7-day token never reaches JavaScript (XSS-safe), while the access token stays in memory.
  - **Frontend v1 (this spec):** access + refresh tokens in memory behind a `TokenStore` seam;
    silent-refresh-on-boot implemented. A hard reload requires re-login until the cookie ships.
  - **Rejected:** storing the refresh token in `localStorage`/`sessionStorage` — a 7-day
    account-takeover token exposed to XSS is unacceptable for a BFSI compliance product.
  - **Backend follow-up (recommended, not blocking this spec):** set + read the refresh cookie on
    `login`/`refresh`/`logout`. When it lands, the frontend's boot-refresh restores sessions with
    **zero rework** — only the `TokenStore`'s refresh source changes (JS memory → cookie).

## Acceptance Criteria

- [ ] Visiting a protected route while unauthenticated redirects to `/login`.
- [ ] Submitting valid credentials on `/login` stores the access token in memory and lands on `/`.
- [ ] After login, the api-client attaches `Authorization: Bearer <token>` and `GET /users/me`
      succeeds, rendering the user's name in the shell top bar.
- [ ] Registering a new account then auto-logs-in and lands in the app.
- [ ] Invalid login credentials show a generic inline error and do not leak field-level detail.
- [ ] An expired access token triggers exactly one silent refresh+retry; a failed refresh clears the
      session and redirects to `/login`.
- [ ] Logout clears the in-memory token, resets the api-client token, clears the query cache, and
      redirects to `/login` — even if the logout request fails.
- [ ] Authenticated users visiting `/login` or `/register` are redirected to `/`.
- [ ] No token or password is ever written to `localStorage`, `sessionStorage`, the URL, or logs.
- [ ] All API access is via `src/hooks/` over the typed api-client; no `fetch()` in components; all
      types sourced from `api.generated.ts`.
