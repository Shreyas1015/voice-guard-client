# Product Roadmap (Frontend)

**Product:** VoiceGuard · **Brief:** Real-time multi-agent AI compliance supervisor for Indian BFSI call centres (`product-breif.md`) · **Last updated:** 2026-06-30
**Walking skeleton:** SPEC-001 — Auth & App Shell (login → token-in-memory → bearer-authed `GET /users/me` via the generated client + TanStack Query, rendered inside a protected layout). Build first.

> LIVING document — the altitude ABOVE specs. `/write-roadmap` writes it from the product brief
>
> - the backend `openapi.json`. `/write-spec` reads it to pick the next spec (one whose
>   `Implements` backend spec is SHIPPED) and flips a row's **Spec ID** + **Status** as specs are
>   created. Update in place; never delete history.
>
> This is NOT a mirror of the backend roadmap — it re-decomposes the product along **frontend
> axes** (screens, flows, personas, real-time). The OpenAPI is the _contract_, not the roadmap:
> one screen composes many endpoints, and many endpoints have no UI.

---

## Contract Reality Notes (read before planning)

- **Backend is COMPLETE.** All 47 REST endpoints in `openapi.json` plus the alert WebSocket are
  SHIPPED, so no _frontend_ row is `BLOCKED` on backend availability — ordering is driven by
  frontend dependencies only. (The one optional backend add — pushing transcript/live-state over
  WS — is the recommended enhancement noted below; it is not required for any MVP screen.)
- **Real-time = WebSocket (alerts) + REST (state) — a deliberate hybrid.** The backend ships a
  **native FastAPI WebSocket** (SPEC-015, server `src/runtime/routers/v1/alerts_ws.py`) — NOT
  Socket.IO, so the frontend uses the **browser `WebSocket` API**, not `socket.io-client`.
  - **Endpoint:** `WS /ws/organizations/{org_id}/alerts?token=<access_token>` (no `/api/v1`
    prefix). The token rides a **query param** (browsers can't set `Authorization` on a WS).
    Close codes: `4401` = bad/expired token (→ refresh + reconnect), `4403` = non-member (→ stop).
  - **Payload:** one JSON frame per `Alert` `{ call_id, severity, source_agent, message,
risk_score, created_at }`. Redis pub/sub, **live-only, no replay** (the durable record is
    `Violation`, read over REST). Published the instant an assessment `has_violation` — this is
    the ~400 ms nudge path.
  - **What is NOT pushed:** live transcript, risk/sentiment gauge, dashboard grid, lists — these
    are written to Redis/Postgres and read over **REST** (`…/live-state`, `…/transcript`,
    `…/dashboard`). The internal audio/transcript/window Redis buses are worker plumbing, not
    browser-facing.
  - **Frontend pattern (best-for-product, not effort):** push **alerts** over the WS; on each
    alert, **invalidate the relevant TanStack Query caches** (that call's `live-state`/`violations`,
    the `dashboard`) so aggregate state refreshes without a poll loop; keep a **light
    visibility-aware poll (~1–2 s) only as a fallback** for transcript growth / gauge drift during a
    clean (no-violation) stretch. Pushing aggregates over the socket would be _worse_, not better —
    WS-as-signal + REST-as-source-of-truth is the correct production shape.
  - **Recommended backend enhancement (not blocking the MVP):** to make the live transcript +
    live-state truly push (smoother than any poll), add transcript-chunk + live-state WS events
    mirroring the existing alert bus. Tracked as the **BE-PUSH** enhancement row below; until it
    lands, SPEC-005 falls back to the light poll. This is the one place "best for product" exceeds
    today's contract — a backend change, not a frontend one.
- **Multi-tenant.** Nearly every resource is nested under `/api/v1/organizations/{org_id}/…`, so an
  **active-org context** (selected org + the user's role in it) is a hard dependency of every
  feature surface — established in SPEC-002.
- **Auth = bearer JWT + refresh.** `POST /auth/login` → `{ access_token, refresh_token, expires_in }`.
  Access token lives in memory (React context), refresh rotates it; never localStorage (CLAUDE.md).
- **Endpoints with NO UI (intentionally excluded):** `GET /v1/health`, `GET /v1/ready`,
  `POST …/calls/{id}/audio` (audio ingestion), `POST /agents/{regulator|script-auditor|sentiment|safety}/evaluate`
  and `POST …/calls/{id}/assess` (machine-to-machine agent orchestration). These are the backend's
  hot path, not screens. An optional internal "agent playground" could wrap them later — not roadmapped.

---

## Feature Areas & Personas

| Feature Area                     | Persona(s)                        | What the user does here                                                                                                                |
| -------------------------------- | --------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------- |
| Auth & Identity                  | All                               | Register, log in/out, token refresh, view profile, DPDPA self-service (export / erase my data).                                        |
| App Shell & Org Context          | All                               | Role-based navigation + route guards, active-organization switcher, the shared real-time (WebSocket alert) client + status primitives. |
| Live Supervision                 | SUPERVISOR (+ AGENT for own call) | Watch all active calls with live risk/sentiment; drill into one live call — transcript, window verdicts, nudges.                       |
| Calls & Transcript Review        | SUPERVISOR, COMPLIANCE_ADMIN      | Browse/filter calls; inspect a call's lifecycle, full transcript, redacted transcript, and PII summary.                                |
| Violations & Incidents           | COMPLIANCE_ADMIN, SUPERVISOR      | Review the violations register (filter by severity/regulator), open a violation, file & track incident tickets.                        |
| Post-Call Compliance & Reporting | COMPLIANCE_ADMIN                  | Read auto-generated call summaries + compliance scores; run org compliance reports; export audit trails.                               |
| Knowledge Base                   | COMPLIANCE_ADMIN                  | Manage RBI/SEBI/IRDAI circulars (ingest/list/delete) and semantic-search them; back the citations on violations.                       |
| Org Administration               | OWNER, COMPLIANCE_ADMIN           | Manage org settings, members + role assignment, and teams + team membership.                                                           |

> Personas (OWNER / COMPLIANCE_ADMIN / SUPERVISOR / AGENT — from `OrgRole`) are different surfaces
> over the same multi-tenant API; the role comes from the user's membership in the active org.

---

## Spec Roadmap (dependency-ordered)

| Order   | Spec ID  | Name                                                    | Feature Area                     | Implements (backend domain)                                                       | Depends On | Skeleton | Status      |
| ------- | -------- | ------------------------------------------------------- | -------------------------------- | --------------------------------------------------------------------------------- | ---------- | -------- | ----------- |
| 1       | SPEC-001 | Auth & App Shell                                        | Auth & Identity                  | `auth/*`, `users/me`                                                              | —          | ✅ yes   | READY       |
| 2       | —        | Org Context & Role-Based Navigation                     | App Shell & Org Context          | `organizations` (list/get), `organizations/{id}/members/me`                       | 1          | —        | NOT_STARTED |
| 3       | —        | Shared Real-Time (WebSocket) Client & Status Primitives | App Shell & Org Context          | `WS …/alerts` + `…/dashboard`, `…/live-state` (foundation — the live transport)   | 2          | —        | NOT_STARTED |
| 4       | —        | Supervisor Live Dashboard                               | Live Supervision                 | `…/dashboard`, `…/calls` (list), `…/calls/{id}/live-state`                        | 3          | —        | NOT_STARTED |
| 5       | —        | Live Call Detail & Nudges                               | Live Supervision                 | `…/calls/{id}/live-state`, `…/windows`, `…/transcript`, `…/calls/{id}/violations` | 4          | —        | NOT_STARTED |
| 6       | —        | Calls & Transcript Review                               | Calls & Transcript Review        | `…/calls`, `…/transcript`, `…/redacted-transcript`, `…/pii-summary`               | 3          | —        | NOT_STARTED |
| 7       | —        | Violations Register & Incident Tickets                  | Violations & Incidents           | `…/violations`, `…/violations/{id}/ticket`, `…/tickets`                           | 6          | —        | NOT_STARTED |
| 8       | —        | Post-Call Compliance & Reporting                        | Post-Call Compliance & Reporting | `…/calls/{id}/summary`, `…/compliance-report`, `…/calls/{id}/audit-export`        | 6          | —        | NOT_STARTED |
| 9       | —        | Knowledge Base (Circulars & Search)                     | Knowledge Base                   | `knowledge-base/circulars`, `knowledge-base/search`                               | 2          | —        | NOT_STARTED |
| 10      | —        | Org Administration (Members & Teams)                    | Org Administration               | `organizations` (create/update), `…/members`, `…/teams`                           | 2          | —        | NOT_STARTED |
| 11      | —        | Account & DPDPA Self-Service                            | Auth & Identity                  | `users/me`, `users/me/export`, `users/me/erase`                                   | 1          | —        | NOT_STARTED |
| BE-PUSH | —        | (Backend) Push transcript + live-state over WS          | Live Supervision                 | _(backend)_ new WS events mirroring the alert bus → upgrades SPEC-005 to push     | 5          | —        | NOT_STARTED |

> `Spec ID` is `—` until `/write-spec` creates the file and assigns the real number.
> `Implements` = the backend domain this UI consumes; all are SHIPPED, so no row is BLOCKED.
> `Depends On` references other _frontend_ rows. Exactly one row is the `✅ yes` skeleton, and it
> depends on nothing.

---

## Build Sequence Rationale

1. **Auth & App Shell (walking skeleton — build first).** The thinnest end-to-end slice that proves
   the whole stack wires up: a login form posts to `/auth/login`, the access token goes into a React
   context (never localStorage), the api-client middleware attaches it as a bearer header, and a
   protected layout fetches `GET /users/me` through a TanStack Query hook and renders the user. This
   exercises routing + auth + openapi-fetch + TanStack Query before any feature screen exists. (The
   WS alert client is layered in at SPEC-003, once an org context exists to scope the channel.)
2. **Org Context & Role-Based Navigation.** Every other surface is nested under `{org_id}` and gated
   by role. This establishes the active-org switcher (`GET /organizations`), reads the user's role
   (`…/members/me`), and builds the role-aware nav + route guards for the 4 personas. Nothing feature
   -specific can be built correctly until org + role context exists.
3. **Shared Real-Time (WebSocket) Client & Status Primitives.** Built once, depended on by every
   live screen: a native-`WebSocket` hook that connects to `WS …/alerts?token=`, handles the
   `4401`/`4403` close codes (refresh-and-reconnect / stop), reconnects with backoff, and on each
   `Alert` **invalidates the relevant TanStack Query caches** so aggregate state refreshes without
   polling. Ships alongside a small alert store, a visibility-aware light-poll fallback hook (for
   transcript/gauge drift), and the reusable Severity / risk-score / call-status badge primitives.
   Needs `NEXT_PUBLIC_WS_URL` in `src/lib/env.ts` and a hand-authored `Alert` type in
   `src/types/domain.types.ts` (the WS payload is not in `api.generated.ts`).
4. **Supervisor Live Dashboard.** First real persona surface and the product's signature screen — the
   grid of active calls with live risk + sentiment. A WS alert paints the red flag instantly and
   invalidates the dashboard query to pull fresh state; the light poll keeps gauges current between
   alerts.
5. **Live Call Detail & Nudges.** Drill-down from the dashboard into a single live call: the
   agent-facing **nudge arrives push over the WS** (the ~400 ms moment), violations land as they're
   detected, while transcript + per-window verdicts refresh via the light poll (upgraded to push if
   the **BE-PUSH** backend enhancement lands). Depends on the dashboard for navigation and on the
   SPEC-003 real-time client for liveness.
6. **Calls & Transcript Review.** The post-hoc, non-live counterpart: browse/filter the call list and
   inspect a finished call's transcript, redacted transcript, and PII summary. Independent of the live
   screens (depends only on the shared client), so it can proceed in parallel after SPEC-003.
7. **Violations Register & Incident Tickets.** Sits on top of calls — list/filter violations by
   severity & regulator, open a violation's evidence + circular citation, file a ticket, and track it.
8. **Post-Call Compliance & Reporting.** The "show RBI our audit log" surface — call compliance
   scores + summaries, org-level compliance reports, and audit-trail export. Builds on call review.
9. **Knowledge Base (Circulars & Search).** Compliance-admin tooling to manage the RBI/SEBI/IRDAI
   circular corpus and search it; closes the loop by backing the citations shown on violations.
10. **Org Administration (Members & Teams).** Owner/admin management of org settings, members + role
    assignment, and teams. Lower in the order because day-to-day compliance work doesn't depend on it.
11. **Account & DPDPA Self-Service.** Profile + the DPDPA data-rights flows (export / erase). Small,
    cross-cutting, and not blocking any feature surface — shipped late once the core product stands.

**BE-PUSH (backend enhancement, optional).** The only piece where the best-for-product design
exceeds today's contract: have the server publish transcript-chunk + live-state events over a WS
channel (mirroring the existing alert bus), so the live-call screen streams smoothly instead of
poll-refreshing. It upgrades SPEC-005 from poll-fallback to true push and is invisible to every
other screen. Not required for the MVP or the core demo — the nudge already pushes today.

---

## Roadmap Statuses

| Status      | Meaning                                         |
| ----------- | ----------------------------------------------- |
| NOT_STARTED | On the roadmap, no spec file yet                |
| BLOCKED     | Backend spec it `Implements` is not SHIPPED yet |
| DRAFT       | `/write-spec` wrote a SPEC-XXX (in `draft/`)    |
| READY       | Spec approved — plannable                       |
| PLANNED     | `/write-plan` created a plan                    |
| IN_PROGRESS | Being built                                     |
| SHIPPED     | Complete and live                               |
| CANCELLED   | Removed from the roadmap                        |
