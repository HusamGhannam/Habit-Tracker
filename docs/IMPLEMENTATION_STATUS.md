# Implementation status

## Milestones

| Phase | Status | Evidence or gate |
| --- | --- | --- |
| 9.1 Development foundation | Verified | Safe setup, independent PostgreSQL test connection, Sanctum smoke coverage and locked scaffold build verified. |
| 9.2 Database schema and models | Verified | Seven PostgreSQL entities with approved constraints, models, and factories. Verified disposable-schema migration, rollback, and reapplication. |
| 9.3 Authentication and account | Verified | Ten OpenAPI routes, session and recovery behavior, versioned updates, and archived timezone scheduling passed PostgreSQL tests. Live mail delivery remains deployment verification. |
| 9.4 Habit and target management | Verified | Nine habit and target routes, lifecycle and ordering, prospective measurement changes, and concurrent idempotent creation. Completion filtering and habit details depend on later calculation milestones. |
| 9.5 Domain engines | Not started | |
| 9.6 Activity and idempotency | Not started | |
| 9.7 Dashboard and history | Not started | |
| 9.8 Analytics and API completion | Not started | |
| 10–12 Verification, PWA and deployment | Not started | |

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

## Next implementation task

Implement the independently tested period, progress and streak engines in Phase 9.5. Then use their results in the habit detail, completion filter, and dashboard paths. The [original decision register](decisions/0001-open-decisions.md) continues to govern deferred decisions.
