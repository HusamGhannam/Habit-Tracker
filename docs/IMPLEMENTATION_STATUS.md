# Implementation status

## Milestones

| Phase | Status | Evidence or gate |
| --- | --- | --- |
| 9.1 Development foundation | Verified | Safe setup, independent PostgreSQL test connection, Sanctum smoke coverage and locked scaffold build verified. |
| 9.2 Database schema and models | Verified | Seven PostgreSQL entities with approved constraints, models, and factories. Verified disposable-schema migration, rollback, and reapplication. |
| 9.3 Authentication and account | In progress | Logout and shared API session, CSRF, and error handling verified. Other account workflows depend on the pending decisions below. |
| 9.4 Habit and target management | Not started | |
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

- Implemented `POST /api/v1/auth/logout`. The route requires a first-party Sanctum session and an authenticated web guard. A matching CSRF token is enforced on API mutations, including when a browser supplies a same-origin hint. Logout invalidates the session, rotates the token, and returns HTTP 204.
- The API error renderer uses the contract envelope and hides exception details even in debug mode. The full suite passed 71 tests and 228 assertions, including logout authentication, CSRF rejection, session rotation, and safe API errors. Route inspection found one application endpoint of 37.
- Registration, login, password recovery, account settings, timezone history and scheduling, and their feature and delivery checks remain to be implemented.

## Next implementation task

Continue Phase 9.3 account and Sanctum session workflows. Confirm the affected OpenAPI refinements and authentication policy (D11/D13), account revision behavior (D06), and pending target handling during timezone changes (D04). The [original decision register](decisions/0001-open-decisions.md) continues to govern deferred decisions.
