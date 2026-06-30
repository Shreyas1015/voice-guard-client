# QUALITY_SCORE.md — Domain Health Grades

Updated by /garbage-collect after every feature.

## Grading Rubric

| Grade | Meaning                                                        |
| ----- | -------------------------------------------------------------- |
| A     | All invariants met, coverage above threshold, zero known debt  |
| B     | Minor issues, coverage at threshold, low-priority debt logged  |
| C     | Layer violation OR coverage below threshold OR unresolved debt |
| D     | Multiple violations, significant coverage gaps                 |

## Architecture Health

| Check                                | Status |
| ------------------------------------ | ------ |
| No cross-layer imports               | PASS   |
| No files > 400 lines                 | PASS   |
| No process.env outside env.ts        | PASS   |
| No console.log in src/               | PASS   |
| No direct fetch() in components      | PASS   |
| api.generated.ts not manually edited | PASS   |
| Utils: 100% test coverage            | PASS   |

## Domain Grades

| Domain          | Grade | Coverage                              | Last Updated | Notes                                                                            |
| --------------- | ----- | ------------------------------------- | ------------ | -------------------------------------------------------------------------------- |
| Auth (SPEC-001) | A     | utils 100% / hooks 100% / features 87 | 2026-06-30   | 54 unit tests + 3 e2e (chromium). Gate green. 3 low-priority debt items (P2/P3). |
