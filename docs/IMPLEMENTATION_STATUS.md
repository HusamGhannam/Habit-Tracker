# Implementation status

## Milestones

| Phase | Status | Evidence or gate |
| --- | --- | --- |
| 9.1 Development foundation | Verified | Safe setup, independent PostgreSQL test connection, Sanctum smoke coverage and locked scaffold build verified. |
| 9.2 Database schema and models | Verified | Seven PostgreSQL entities with approved constraints, models, and factories. Verified disposable-schema migration, rollback, and reapplication. |
| 9.3 Authentication and account | Verified | Ten OpenAPI routes, session and recovery behavior, versioned updates, and archived timezone scheduling passed PostgreSQL tests. Live mail delivery remains deployment verification. |
| 9.4 Habit and target management | Verified | Nine habit and target routes, lifecycle and ordering, prospective measurement changes, and concurrent idempotent creation. Completion filtering and habit details depend on later calculation milestones. |
| 9.5 Domain engines | Verified | Independent period, progress and streak engines with exact quantities, archived calendar rules and provisional records. |
| 9.6 Activity and idempotency | Verified | Entry mutations, strong ETag preconditions, permanent measurement locking, replay and expiry, and real PostgreSQL race tests. |
| 9.7 Dashboard and history | Verified | Dashboard, habit details, progress, streaks, period history and both entry history collections use consistent reads. |
| 9.8 Analytics and API completion | Verified | Seven analytics routes, 37-operation OpenAPI verification and a local PostgreSQL performance baseline. |
| 10 Backend verification | Complete with performance follow-up | Security and concurrency checks, restore rehearsal, OpenAPI validation, and multi-client benchmark complete. Two five-year workloads exceeded provisional p95 targets. |
| 11–12 PWA and deployment | Not started | |

## Phase 9.1

- Setup verifies the local APP_ENV, uncached configuration, and resolved PostgreSQL database and login before migration. It omits forced migration and preserves existing application keys. No schema changes were added in this phase.
- Tests use a dedicated PostgreSQL connection. Normal database variables are excluded from that connection, and cached configuration, connection overrides, automatic parallel database management, and mismatched PostgreSQL identities fail closed.
- The Vite scaffold uses system fonts. The Node version range and npm lockfile are recorded. The cloud build no longer needs Bunny Fonts.
- The implemented infrastructure is local setup, PostgreSQL connection verification, application key initialization, and Sanctum session/CSRF bootstrapping. Application endpoint coverage is 0 of 37. The scaffold provides the welcome page, health check, and Sanctum CSRF endpoint.
- Verified on PHP 8.4.28, Laravel 13.45.0, PostgreSQL 17.12, and Node 24.22.3. Composer manifest and platform checks passed. Pest passed 20 tests and 47 assertions with conflicting application database variables injected. Two setup runs preserved the existing environment file. A clean locked npm install and Vite build passed.
- The schema, business workflows, production auth and authorization, and application concurrency and performance have yet to be verified.

## Phase 9.2

- All seven application tables are implemented with Eloquent models, relationships, and factories. The schema uses bigint identity keys, UTC account timestamps, normalized unique account email, exact decimal entry and target amounts, ownership foreign keys, and indexes for the approved access paths.
- Target versions record measurement unit and precision. Timezone histories record the tzdb release. PostgreSQL exclusion constraints reject overlapping history for the same owner and accept adjacent intervals. Dependent rows restrict permanent parent deletion. Entry deletion leaves idempotency records intact. These rules reflect [the approved decisions for D02, D03, and D12](decisions/0002-historical-measurement-timezone-and-deletion.md).
- Migrations applied to both verified local PostgreSQL 17 databases. An isolated PostgreSQL schema verified migration, rollback, and reapplication with existing rows and generated identifiers. Rollback of the account timestamp conversion rejects values the older type cannot represent.
- The full PostgreSQL-backed suite passed 65 tests and 204 assertions, including ownership restrictions, invalid values and orphan rows, history overlap, exact quantities, independent idempotency records, and migration round trips. Pint and Git whitespace checks passed.
- The schema supports permanent unit locking and timezone release tracking. The transactional first-entry lock, timezone rule archive retrieval, and feature-level concurrency checks belong to later milestones.

## Phase 9.3

- All ten account and authentication endpoints are implemented. Registration commits the user and initial timezone together. Login and logout rotate session state. The API requires the first-party Sanctum session cookie and a matching CSRF token for writes.
- Profile and password changes check the account revision under a PostgreSQL row lock. Only real changes increment it. Recovery produces a generic acknowledgement and sends through the configured mail transport. Reset tokens expire and are consumed on use. A log transport is rejected to keep recovery credentials out of logs.
- The timezone archive compiles versioned IANA rule sets, resolves each interval against its recorded release, handles skipped and repeated midnights, and coordinates pending target changes under the user and habit locks. The cloud workspace has release 2026c configured. [Account and timezone decisions](decisions/0003-account-contract-and-calendar-boundaries.md)
- The full suite passed 88 tests and 352 assertions, including a CSRF and database-backed session cookie round trip, registration rollback, credential and revision errors, password reset expiry and replay, and owner-scoped timezone scheduling with simultaneous target handling. All ten route methods and paths matched OpenAPI. Pint and Git whitespace checks passed.
- Recovery notifications were tested without sending external mail. Verify real delivery and the reset page during deployment and PWA work. Historical local-date filter unions and full analytics remain future milestones.

## Phase 9.4

- Implemented habit creation, listing, updates, archive and restore, active ordering, status history, and target history and scheduling. Private habit reads and writes are owner scoped. The list supports status, applicable period, literal name search and stable ordering. Route inspection verified 19 cumulative application routes against OpenAPI.
- The user and habit row locks protect revisions and target or lifecycle history. A duplicate status timestamp returns a conflict. Target changes preserve activated amounts and schedule at the end of the current period, accounting for an already-scheduled timezone change. Pre-entry measurement changes are versioned prospectively. [Habit API decisions](decisions/0004-habit-api-idempotency-and-status-collisions.md)
- The full PostgreSQL-backed suite passed 112 tests and 506 assertions. Covered invalid measurements, rollback after a key write failure, retained and expired keys, cross-owner requests, ordering revision conflicts, lifecycle collisions, and target boundaries. Two independent PostgreSQL connections verified that a simultaneous matching create waited on the first transaction and replayed the same habit. Pint and Git whitespace checks passed.
- Habit details and the list completion filter require the planned progress and streak calculations. The filter returns 503 while those calculations are unavailable. The permanent first-entry lock is enforced on definition edits once set. Entry registration and treatment of a measurement change still pending at the first entry belong to Phase 9.6.

## Phase 9.5

- The period engine derives contiguous half-open UTC segments from historical targets, lifecycle, and archived timezone rules. It retains natural boundaries, reports why partial or archived segments are ineligible, and yields periods with no entries. Range selection preserves the segment's original bounds. Calendar tests cover Monday weeks, month starts, timezone changes, skipped and repeated local dates, and eligible 23-hour and 25-hour DST days.
- Progress uses exact Brick Math decimals and rational percentages. Streak calculations distinguish participation and perfect streaks and track confirmed and provisional records by frequency. Restoration, frequency changes, and unit changes reset sequences before ineligible segments are skipped. Historical corrections recompute both current and longest streaks. [Domain decisions](decisions/0005-exact-progress-and-provisional-streak-records.md)
- The isolated domain suite passed 42 tests and 162 assertions. The full suite passed 145 tests and 673 assertions, including integration with compiled historical timezone rules. Composer validation, Pint, and Git whitespace checks passed. The 19 existing route methods and paths remain aligned with OpenAPI.
- The engines are independent of Laravel HTTP, Eloquent, and database queries. Entry mutation and live API integration remain downstream. There were no schema or API changes in this phase.

## Phase 9.6

- Implemented entry registration, detail with a version-bound ETag, edit, and hard deletion. Mutations check ownership, current archival state, historical lifecycle, applicable measurement precision, and version preconditions under the user and habit locks. Edits preserve registration time, and the first successful entry locks the measurement permanently.
- A first entry keeps compatible pending target changes and removes an incompatible pending unit or precision change. Entry keys persist across hard deletion and replay the latest surviving entry. Expired keys may be reused and are pruned hourly when the Laravel scheduler is running. [Entry decisions](decisions/0006-entry-preconditions-and-first-measurement-lock.md)
- Mutation responses evaluate the habit summary after commit using a consistent PostgreSQL read, archived timezone rules, exact SQL period totals, and the domain progress and streak engines. Completed and current periods are recalculated when an entry moves across a boundary.
- The full suite passed 164 tests and 841 assertions. Independent PostgreSQL workers verified locking for concurrent same-key creation, stale edits, archive versus entry creation, and first entry versus unit scheduling. A simulated summary failure after commit replayed the saved entry on retry. Pint, Git whitespace checks, and all 23 route method and path comparisons against OpenAPI passed.
- No schema changes were needed. The two paginated history collections, habit details, completion filtering and dashboard remain for Phase 9.7. The scheduler is registered but still needs a production runner during deployment.

## Phase 9.7

- Implemented the dashboard, habit details, live progress, streak records, period history, entry history, and per-habit entry history. The habit completion filter now uses exact progress. Dashboard filters leave the overall summary unchanged.
- Read endpoints use a repeatable-read snapshot and batch historical definitions and period totals. Activity cursors use the exact performed timestamp plus ID and are authenticated and scoped to the owner and filter. Local-date queries handle disjoint UTC ranges on repeated dates. Habit details total only the current unit and entry history shows historical units. [Read API decisions](decisions/0007-history-and-read-api-contract.md)
- The full PostgreSQL-backed suite passed 176 tests and 996 assertions. Tests verified the global dashboard summary, owner isolation, batched queries across ten habits, exact cursor ties, tampering and mismatched filters, archived history defaults, and disjoint local-date ranges. All 30 implemented route methods and paths matched OpenAPI. Pint and Git whitespace checks passed.
- No schema changes or deployment were needed. Representative load benchmarks and the seven analytics endpoints are still pending.

## Phase 9.8

- Implemented overview, per-habit metrics, trends, activity and performance heatmaps, behavior, and prior-range comparison. Analytics use a consistent read snapshot, archived local time, shared period and progress engines, and exact equal-habit rates. Raw counts include entries from ongoing and partial periods. [Analytics decisions](decisions/0008-analytics-contract-and-limits.md)
- The full PostgreSQL suite passed 191 tests and 1,176 assertions. Tests cover partial and archived periods, disjoint date intervals, exact participation and completion, mixed measurement units, period attribution, prior-range deltas, corrections and deletion, owner isolation, throttling, and chart bounds.
- All 37 route methods and paths matched OpenAPI. JSON Schema validation covered 237 successful responses across the 37 operations and 112 documented error responses captured from the test suite. Corrected the contract's escaped decimal patterns and aligned the account fixture with the database's initial version. Pint, Composer validation, and Git whitespace checks passed.
- A single-client cloud fixture with 20 mixed-frequency habits and 600 entries measured the 90-day overview at 137 ms median with 11 SQL queries. Weekly trends measured 190 ms median and comparison measured 151 ms median. Each endpoint had one warm-up and eight timed in-process requests against PostgreSQL. Representative multi-client p95 benchmarks remain Stage 10 work.

## Stage 10

- The PostgreSQL suite passed 199 tests and 1,228 assertions. OpenAPI matched all 37 registered operations, and JSON Schema validated 241 successful responses and 115 documented errors. Pint, Composer validation, and the locked Composer and npm dependency audits passed.
- Hardened database error reporting and password recovery mail configuration. Verified separate-session revocation and added PostgreSQL races for target and timezone changes, reorder and archival, and idempotency cleanup and reuse.
- Restored all seven application tables with 525,840 synthetic entries and the archived timezone rules. Restored data matched the source, and the application returned the same habit and analytics responses at a fixed instant.
- The backend is ready for PWA integration. Under four concurrent clients, the five-year dashboard reached 1.91 s p95 and the all-time overview reached 2.51 s p95. Production performance and operating procedures remain open. [Full verification report](10-backend-verification.md)

## Next implementation task

Begin Stage 11 PWA implementation after confirming the frontend framework and deployment topology under D15. Track the long-history latency results through deployment verification.
