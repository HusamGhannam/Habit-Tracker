# Functional requirements V1.1

Local FR labels are documentation identifiers, not a claim of original numbering.

| ID | Requirement | Acceptance summary |
|---|---|---|
| FR-A1 | Register, login, logout | Account and initial timezone atomic; secure session |
| FR-A2 | Password recovery and password change | Token flow, rate limits, generic recovery acknowledgement |
| FR-A3 | Profile and tracking timezone | Manual scheduled change, history preserved |
| FR-H1 | Create and customize habit | Name, description, motivation, icon, base color, measurement unit, target |
| FR-H2 | Edit habit | Ownership, protected fields, version check, unit lock |
| FR-H3 | Archive, list archived, restore | Active/archived only; history retained; restore resets current streaks |
| FR-H4 | Reorder active habits | Complete owned active list, atomic update |
| FR-T1 | Define daily/weekly/monthly target | Positive exact amount; one applicable definition |
| FR-T2 | Change target | Next current-period boundary, one pending definition, historical targets retained |
| FR-E1 | Quick log activity | Positive amount, performed timestamp defaults now, optional note, idempotency |
| FR-E2 | Backdate activity | No future/pre-start/archival entries; habit currently active |
| FR-E3 | Edit/delete entry | Hard delete; no transfer; preserve created_at; recalculate affected metrics |
| FR-P1 | Compute progress | Sum entries, raw percentage, remaining, statuses; no physical reset |
| FR-P2 | Two streaks | Current and longest participation and perfect, separate frequencies |
| FR-D1 | Dashboard | One consolidated request, active cards, target, progress, streaks, ordering |
| FR-D2 | Filters and refresh | Period and completion filters, stable overall summary; update after mutation/boundary |
| FR-D3 | Visual feedback | Base color darkens to 100%; numeric overachievement visible; empty state |
| FR-HI1 | Habit details and history | Current/longest streaks, lifetime effort, targets and period history |
| FR-HI2 | All activity history | Chronological cursor pagination, filters, correction controls |
| FR-AN1 | Analytics overview | Participation, completion, normalized progress, total actions, targets achieved |
| FR-AN2 | Individual and cross-habit analytics | Equal habit weight; no incompatible unit sums; historical targets |
| FR-AN3 | Heatmaps | Overall daily entry counts; individual period achievement |
| FR-AN4 | Trends and patterns | Absolute and relative trends; historical local weekday/time-of-day |
| FR-AN5 | Date filters and comparisons | Full eligible finished periods, range entry counts, prior equivalent range, null when insufficient |

## Non-functional requirements
Mobile-first iPhone PWA; usable on desktop; accessible contrast, non-color status cues, keyboard and screen-reader labels; simple quick-entry workflow. HTTPS, CSRF, secure cookies, password hashing, ownership, parameterized queries, safe error responses, logs without secrets. PostgreSQL transactions and constraints, repeatable tests, backups and restoration verification. Modular code, documented contracts, Git. Target dashboard experience ~2 seconds on normal connectivity; provisional API p95 dashboard/entry/history <500 ms, ordinary analytics <1 s, longer analytics <2 s under defined representative load. Benchmark before claiming compliance. No offline writes in V1.
