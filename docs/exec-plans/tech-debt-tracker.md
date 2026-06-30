# Technical Debt Tracker

## Severity

| Level | Fix by                                            |
| ----- | ------------------------------------------------- |
| P0    | Immediately — security/XSS/token exposure         |
| P1    | Within 2 sprints — blocks features or causes bugs |
| P2    | Within quarter — degrades quality or DX           |
| P3    | When in area — code smell                         |

## Open Debt

| ID     | Severity | Area           | Description                                                                                                                                                                                                                                                        | Created By | Date       |
| ------ | -------- | -------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ | ---------- | ---------- |
| TD-001 | P2       | Auth / session | Session persistence across reload: v1 is memory-only. Resolved when the backend issues the refresh token as an httpOnly cookie — frontend already has the TokenStore seam + boot-refresh, so it upgrades with zero rework. (BE follow-up; see SPEC-001 Decisions.) | PLAN-001   | 2026-06-30 |
| TD-002 | P3       | Auth / forms   | shadcn `form` component not generated: the shadcn CLI silently no-op'd `add form`. Auth forms use react-hook-form directly over Input/Label/Button instead of the shadcn Form wrapper. Works and is a11y-compliant.                                                | PLAN-001   | 2026-06-30 |
| TD-003 | P2       | Real-time      | Real-time transcript/live-state push (BE-PUSH): backend only pushes alerts over WS; live transcript/live-state stay REST-polled until a backend enhancement lands. Not blocking; tracked in ROADMAP.md (BE-PUSH row).                                              | PLAN-001   | 2026-06-30 |

## Resolved Debt

| ID           | Description | Resolved By | Date |
| ------------ | ----------- | ----------- | ---- |
| _(none yet)_ | —           | —           | —    |
