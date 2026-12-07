# PostgreSQL database design V1.0

Seven application tables; framework sessions, password reset and migration tables separate. PKs BIGINT identity; FK BIGINT not null. UTC instants using TIMESTAMPTZ. All columns required unless marked nullable. Version defaults 1, timestamps default current time; updated_at maintained by application. No physical SQL migration has been executed.

```mermaid
erDiagram
 USERS ||--o{ HABITS : owns
 USERS ||--|{ USER_TIMEZONE_HISTORIES : defines
 USERS ||--o{ IDEMPOTENCY_KEYS : submits
 HABITS ||--|{ HABIT_TARGETS : defines
 HABITS ||--o{ HABIT_ENTRIES : records
 HABITS ||--|{ HABIT_STATUS_HISTORIES : tracks
```

## Columns
| Table | Column definitions |
|---|---|
| users | id PK; name varchar(100); email varchar(255) normalized unique; password varchar(255) hash; email_verified_at timestamptz nullable; remember_token varchar(100) nullable; version integer; created_at, updated_at timestamptz |
| habits | id PK; user_id FK; name varchar(100); description, motivation text nullable; unit varchar(50); allows_decimal boolean; unit_locked_at timestamptz nullable; icon varchar(50); color varchar(7); status varchar(10) default active; start_at timestamptz; display_order integer; version integer; created_at, updated_at timestamptz |
| habit_targets | id PK; habit_id FK; target_amount numeric(12,3); period varchar(10); effective_from timestamptz; effective_until timestamptz nullable; created_at, updated_at timestamptz |
| habit_entries | id PK; habit_id FK; amount numeric(12,3); performed_at timestamptz; note text nullable; version integer; created_at, updated_at timestamptz |
| habit_status_histories | id PK; habit_id FK; status varchar(10); effective_at timestamptz; created_at timestamptz |
| user_timezone_histories | id PK; user_id FK; timezone varchar(100) IANA; effective_from timestamptz; effective_until timestamptz nullable; created_at, updated_at timestamptz |
| idempotency_keys | id PK; user_id FK; key uuid; operation varchar(50); request_hash varchar(64); resource_type varchar(50); resource_id bigint (not FK); result_status smallint; created_at, expires_at timestamptz |

## Integrity
All six ownership FKs cascade on permanent parent deletion (proposed physical policy, not a user-facing deletion feature). Habit status redundancy updated with append-only lifecycle event in one transaction. Permanent unit lock set atomically on first successful entry, never cleared. No entry soft-delete or target FK; historical target lookup by habit and performed instant. No user timezone cache column. Independent idempotency metadata survives entry deletion; no raw payload copies.

Checks: positive finite amount and target (explicitly exclude numeric NaN); positive versions; display_order >=0; status active/archived; period daily/weekly/monthly; valid #RRGGBB; effective_until null or > effective_from; expires_at > created_at. Unique normalized email; unique (user_id,key); unique (habit_id,effective_at) for status. PostgreSQL exclusion constraints using btree_gist and tstzrange(effective_from,effective_until,'[)') for target per habit and timezone per user. Null upper bound unbounded. Service transaction enforces continuous timeline, exactly one applicable definition from start, at most one future target; constraints alone do not ensure no gaps or minimum children. Reject excessive decimal precision before fixed-scale storage can round. IANA validity and integer-only units enforced in application. No progress/streak/analytics/period tables.

## Indexes
- users(email) unique; habits(user_id,status,display_order); habit_entries(habit_id,performed_at); habit_targets(habit_id,effective_from); habit_status_histories(habit_id,effective_at) unique; user_timezone_histories(user_id,effective_from); idempotency_keys(user_id,key) unique; idempotency_keys(expires_at). PK/exclusion indexes automatic. Consider entry ID tie-breaker in index after query plan measurement.

## Temporal reconstruction
Generate natural local calendar periods, intersect with habit start, target validity and timezone validity. Preserve nonoverlapping UTC segments; lifecycle intervals determine full eligibility and entry validity. Split/reset at applicable frequency and restoration events; do not reset for timezone-only interruptions. Include zero-entry eligible periods. Use one evaluation instant. Do not divide timestamps into fixed 24-hour days. Historical unit metadata and future timezone database rule changes remain open decisions; see register.

## Transactions
Registration creates user and initial zone; habit creation creates habit, target, status and key; target change replaces pending interval atomically; lifecycle status and event commit together; entry mutation and permanent unit lock/key commit together; timezone change and affected pending target changes atomic; reorder atomic. User coordination lock → idempotency check → habits ascending ID → dependent records. Recheck ownership, versions, dates and lifecycle under protection. Derived calculations after commit, consistent read snapshot as appropriate. Cleanup expired keys. Migration order users, habits, targets, entries, status history, timezone history, keys; install needed extension before exclusion constraints. Test against real PostgreSQL.
