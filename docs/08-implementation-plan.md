# Implementation plan — Stage 9

Work in small Git commits; each milestone has tests and review. Do not generate the full backend in one pass. Before each task consult business rules, API, database, architecture and open decisions. Resolve blockers before affected code.

| Phase | Deliverable | Acceptance gate |
|---|---|---|
| 9.1 | Laravel 13 scaffold, compatible PHP/Composer/PostgreSQL, Git, Sanctum/Pest setup, env example | Runtime verified; dev/test DB separated; smoke tests; secrets ignored |
| 9.2 | Seven migrations, model relationships, indexes, constraints, factories | Migrate/rollback on PostgreSQL; integrity tests; close measurement/timezone storage decisions first |
| 9.3 | Authentication, account, initial/scheduled timezone | Session/CSRF/ownership/recovery tests; timezone history consistent |
| 9.4 | Habit, target, lifecycle and ordering | Atomic creation; version and interval tests; scheduling policy resolved; implement reusable boundary helpers before full engine |
| 9.5 | Pure Period, Progress, Streak engines | BR-21–27 fixtures; decimal and DST tests; no DB/HTTP dependencies |
| 9.6 | Entry mutations and idempotency | Atomic locking; backdate/edit/delete; replay and concurrent tests |
| 9.7 | Dashboard, details and history | Consistent snapshot, batch reads, cursor, stable summary, all relevant endpoints |
| 9.8 | Analytics and API integration | BR-28 metrics; OpenAPI response validation; 37 endpoints wired; performance baseline |
| 10 | Security, concurrency, performance and integration verification | Full test suite, threat review, backup/restore test, representative benchmarks |
| 11 | Frontend PWA | Mobile iPhone UX, accessible cards/charts, CSRF/session flow, retry handling, boundary refresh |
| 12 | Deployment | Verify chosen cloud/runtime, HTTPS, migrations, secrets, scheduler, mail, backups, logs, smoke tests |

## Task template
Objective; use-case/rule IDs; files in scope; inputs and outputs; transaction/ownership needs; constraints; explicit expected fixtures; acceptance criteria; test commands; known blockers. Agent must report changed files, tests actually run and outstanding risks. Do not modify unrelated architecture or approved behavior. If a specification conflict appears, document it and ask for resolution before proceeding with the affected implementation. Keep unaffected work moving.

## Definition of done
Implementation matches approved contract; tests run successfully on appropriate database; no exposed secrets or cross-owner data; failure branches tested; migrations reversible where safe; docs synchronized; Git diff reviewed. No claims of completion solely from generated code. Stage 10 complements, not replaces, phase-level testing.
