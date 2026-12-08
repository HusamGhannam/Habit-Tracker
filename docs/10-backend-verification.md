# Stage 10 backend verification

Run on December 8, 2026 against synthetic data in the Codex Cloud workspace.

The V1 backend is ready for Stage 11 frontend integration. Verification passed 199 PostgreSQL tests and 1,228 assertions. All 37 OpenAPI routes matched, and JSON Schema checks passed for 241 success and 115 documented error responses. Commands included `composer test`, `php vendor/bin/pint --dirty`, `composer validate --no-check-publish`, `composer audit --locked`, and `npm audit`. Two long-history workloads missed the provisional p95 targets below.

## Security and integration

- Reviewed the first-party session and CSRF middleware, owner-scoped lookups, version checks, transactional idempotency, SQL parameter binding, recovery, and failure logging. Protected requests use the session guard. The two-browser regression test verifies that password changes rotate the active session, invalidate the second session, and produce `Secure`, `HttpOnly`, `SameSite=Lax` session cookies under HTTPS configuration.
- Laravel's default query-exception logger could include SQL bindings and database diagnostics. The application now records only the connection name and SQLSTATE. A regression test verifies both the log record and the API response.
- Direct log mail was already disabled for password recovery. Recovery now rejects URL-configured log transports and any failover or round-robin chain that can route reset credentials to a log transport. Tests verify the request is rejected before creating a token or sending a notification.
- Composer and npm reported zero known advisories for the locked dependencies on this run. Production TLS, proxy and access logging, cookie settings, reset mail delivery, and secret handling need verification in the deployment environment. General authenticated read and mutation rate limits are still provisional under D14.

## Concurrent writes

- Added separate-process PostgreSQL checks for target replacement racing a timezone update in both orders. The tests verify changed boundaries remain contiguous, activated history is preserved, and a stale target write receives 409.
- Added a reorder-versus-archive race and a concurrent expired-key cleanup and reuse test. They verify the stale ordering revision is rejected and cleanup preserves the replacement entry's idempotency record.
- The race harness requires PostgreSQL to observe the second connection waiting on a lock. Existing tests also cover duplicate entry and habit creation, stale edits, archival versus entry creation, first activity versus measurement scheduling, and retries after a response failure.

## Backup and recovery rehearsal

- Used a disposable PostgreSQL 17 cluster with 16 synthetic users, 160 habits, 525,840 entries, and all 13 migrations applied. `pg_dump --format=custom` created a 3.2 MB archive in 1.1 seconds. `pg_restore --exit-on-error --single-transaction --no-owner --no-acl` restored it into a new database in 2.6 seconds.
- Row counts and SHA-256 checksums of ordered PostgreSQL exports matched for all seven application tables and the migrations table. The restored database retained `btree_gist` and the eight application foreign-key and exclusion constraints. A separate verified archive restored the compiled IANA timezone data.
- The source and restored application produced identical habit detail and 30-day analytics responses at a fixed instant, including a New York timezone fixture, 10 habits, and 870 matching entries. Stage 12 still needs the same rehearsal with the deployment's storage, database roles, and recovery procedures.

## Performance

The fixture used 10 habits per account (six daily, three weekly, and one monthly), three entries per habit per day, eight accounts with one year of history, and eight with five. It used the restored PostgreSQL fixture, real HTTP requests, database sessions and rate limits, and PHP 8.4.28 with OPcache enabled. The x86-64 cloud runtime had a four-CPU quota and a 32 GiB memory limit. Each cell covers one warm-up followed by 12 timed requests per client, with 48 timed requests in the four-client groups. The table reports nearest-rank p95, median, maximum SQL count, and peak PHP allocated memory. It excludes network transit outside the host and shared OPcache memory.

An `EXPLAIN ANALYZE` of the original analytics count query showed about 567 ms spent compiling an unused historical-unit subquery. The query now joins target history only when the response needs unit-compatible amounts. Existing mixed-unit, historical grouping, and owner isolation tests verify the output.

| History | Endpoint | 1 client p50 / p95 | 1 client max SQL | 4 clients p50 / p95 | 4 clients max SQL |
|---|---|---:|---:|---:|---:|
| One year | Dashboard | 245.2 / 281.7 ms | 18 | 313.8 / 426.1 ms | 19 |
| One year | Entry create | 73.0 / 91.6 ms | 18 | 106.2 / 148.1 ms | 19 |
| One year | Entry history | 58.4 / 64.6 ms | 6 | 115.9 / 148.4 ms | 6 |
| One year | 30-day overview | 55.0 / 61.6 ms | 16 | 80.0 / 105.4 ms | 17 |
| One year | All-time overview | 221.4 / 233.3 ms | 25 | 330.7 / 414.9 ms | 26 |
| Five years | Dashboard | 977.6 / 1051.1 ms | 56 | 1263.8 / 1907.1 ms | 57 |
| Five years | Entry create | 197.1 / 234.6 ms | 25 | 286.8 / 393.8 ms | 25 |
| Five years | Entry history | 52.0 / 123.3 ms | 5 | 138.1 / 183.0 ms | 6 |
| Five years | 30-day overview | 55.4 / 82.2 ms | 16 | 83.5 / 112.2 ms | 17 |
| Five years | All-time overview | 975.1 / 1093.1 ms | 63 | 1636.5 / 2507.6 ms | 64 |

The peak PHP allocation was 6 MiB across the sampled requests. Entry creation on the restored database also verified that restored rows, constraints, and identity sequences support normal application writes.

Entry creation, entry history, and 30-day analytics stayed below the provisional API targets in this fixture. The five-year dashboard exceeded its 500 ms target at both levels. Five-year all-time analytics exceeded its 2 s target at four clients. Both derive historical results on demand. Retest these paths on the chosen deployment runtime after profiling or optimizing the historical workload.
