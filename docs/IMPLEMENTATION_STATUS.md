# Implementation status

## Milestones

| Phase | Status | Evidence or gate |
| --- | --- | --- |
| 9.1 Development foundation | Verified | Safe setup, independent PostgreSQL test connection, Sanctum smoke coverage and locked scaffold build verified. |
| 9.2 Database schema and models | In progress | User name and version constraints verified. Target measurement history (D02), timezone rule reproducibility (D03), and permanent parent deletion (D12) are blocked pending approval. |
| 9.3 Authentication and account | Not started | Authentication and account behavior require the schema and applicable decisions. |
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

- PostgreSQL now enforces a 100-character user name and a positive, non-null integer user version with default 1. The migration locks the table while checking existing names and stops if any would need alteration. Eloquent casts the version to integer and excludes it from mass assignment.
- Applied the migration to the verified local development and test databases. Four acceptance cases failed against the original schema. After migration, Pest passed all 25 tests and 58 assertions on PostgreSQL, including valid names at the Unicode character limit, invalid names above it, and zero or negative versions.
- Verified the user migration rollback and reapplication on a temporary PostgreSQL table. The migration preserved existing names and rejected a legacy name it would otherwise shorten. The full suite now passes 27 tests and 68 assertions.
- The remaining user schema changes, six other entities, and PostgreSQL exclusion constraints have yet to be verified. No application services or API endpoints were added in this phase.

## Next implementation task

Confirm D02, D03, and D12 before finalizing target history, timezone history and parent deletion behavior. Continue with the remaining Phase 9.2 migrations, model relationships and real PostgreSQL integrity tests. The [decision register](decisions/0001-open-decisions.md) continues to govern the dependent schema, API and domain work.
