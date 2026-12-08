# Laravel architecture V1.0

Layered modular monolith, domain-centered, pragmatic Laravel conventions. Logical modules auth, account, habits, targets, activity, performance, analytics and integrity; one deployable application. Domain is framework independent; application orchestrates domain and infrastructure. No circular dependencies. No full DDD, microservices, event sourcing, generic repository framework, distributed locking or premature cache.

```mermaid
flowchart TD
 HTTP[Routes / Middleware / Requests / Controllers] --> APP[Application Services]
 APP --> DOMAIN[Pure domain algorithms and value objects]
 APP --> DATA[Eloquent / Query Objects / adapters]
 DATA --> DB[(PostgreSQL)]
 APP --> RESULT[DTO and result objects]
 RESULT --> RES[API Resources / JSON]
```

## Directory plan
```
app/Http/Controllers/Api/V1/   # 11 controllers
app/Http/Requests/             # grouped by module
app/Http/Resources/V1/
app/Http/Middleware/
app/Services/
app/DTOs/
app/Policies/
app/Domain/{Habits,Periods,Progress,Streaks,Analytics,ValueObjects,Enums,Contracts}/
app/Models/
app/Queries/
app/Infrastructure/
app/Exceptions/
app/Rules/
app/Providers/
app/Jobs/
app/Console/Commands/
bootstrap/app.php
config/habits.php
routes/{api,web,console}.php
database/{migrations,factories,seeders}/
tests/Unit/Domain/
tests/Feature/Api/V1/
tests/Integration/{Database,Concurrency}/
docs/decisions/
```
Create classes only when needed. Controllers: Auth, Account, Timezone, Habit, Target, Entry, Dashboard, Progress, Streak, Period, Analytics (Controller suffix). Form Requests for registration/login/recovery/profile/password/timezone/habit create/update/archive/restore/reorder/target change/entry create/update/history filters/analytics filters. Policies HabitPolicy, HabitEntryPolicy, UserPolicy; private ownership-aware lookup. Resources User, Habit, Target, Entry, HabitSummary, Period, Progress, Streak, Dashboard, Analytics (Resource suffix). Middleware RequestId and RequireIdempotencyKey plus framework auth/CSRF/rate-limit; actual atomic idempotency in application transaction. Exception renderer normalizes business and framework errors. Resources do not query or calculate.

## Application services and dependencies
| Service | Responsibility and dependencies |
|---|---|
| AuthService | Laravel auth/password broker; User + initial timezone transaction |
| AccountService | profile/password, User, hashing/session services |
| HabitService | definition/lifecycle/order; Eloquent, MeasurementRules, target initialization, IdempotencyService |
| TargetService | schedule/replace target; target timeline, PeriodService, habit lock |
| TimezoneService | schedule zone and coordinate future target boundaries; timezone queries, shared scheduling logic (no reverse dependency) |
| EntryService | create/edit/delete; models, timeline queries, MeasurementRules, IdempotencyService |
| PerformanceService | PerformanceQuery, PeriodService, ProgressService, StreakService; batch data and prepare summary |
| DashboardService | HabitQuery + PerformanceService; stable global summary and filtered cards |
| AnalyticsQueryService | HistoricalCalendar, AnalyticsQuery, PerformanceService and PeriodMetrics resolve date ranges and derive metrics in one read snapshot |
| IdempotencyService | key lookup/lock/hash/record in caller transaction; no independent commit |

## Domain engines
PeriodService takes habit start, target/status/timezone histories, range, evaluation time; returns chronological TrackingPeriod objects with actual/natural boundaries, target, timezone, eligibility/reasons, state and sequence boundary. Generate local calendar periods and intersect with historical effective intervals; never omit zero-entry periods. ProgressService accepts period and exact total, returns amount/target/remaining/raw percentage/status. StreakService consumes chronological period evaluations, applies reset markers before skipping ineligible periods; shared predicate A>0 or A>=T; ongoing failure does not break, success provisionally extends; longest separate by frequency. PeriodMetrics consumes prepared progress results and computes the BR-28 rates and equal-habit averages. MeasurementRules centralizes exact quantity validation. All receive explicit evaluation instant; Clock interface if useful, immutable date objects. No floats for achievement comparisons.

## Data contracts
DTOs CreateHabitData, UpdateHabitData, ChangeTargetData, CreateEntryData, UpdateEntryData, AnalyticsFilterData (representative). Immutable value objects MeasurementAmount, DateRange, TrackingPeriod, MeasurementUnit, TimezoneIdentifier; result objects ProgressResult, StreakResult, AnalyticsResult. Enums HabitStatus, TrackingFrequency, ProgressStatus, PeriodState, StreakType, StreakState, PeriodIneligibilityReason. API maps internal enum names to approved wire values. Domain has no Laravel dependencies or Eloquent objects in inputs.

## Persistence
Seven Eloquent models with relationships, explicit table names where needed, casts, local scopes and small entity behavior. Use direct Eloquent for simple writes; queries HabitQuery, EntryHistoryQuery, TargetTimelineQuery, StatusTimelineQuery, TimezoneTimelineQuery, PerformanceQuery, AnalyticsQuery for complex reads. No generic CRUD repositories. SQL filters, sums, counts and pagination; PHP period/eligibility/streak/statistical interpretation; frontend color and rendering. Batch history and period aggregates; avoid N+1 per habit or period. Use consistent snapshot for multi-query reads when needed. No independent persisted derived values.

## Workflows
Create habit: authenticate → validate → DTO → HabitService transaction (user lock, key check, validate unit, insert habit/target/status/key) → commit → resource. Register entry: authenticate → validate/authorize → EntryService transaction (user lock, key replay check, habit lock, recheck state/date/unit, insert entry and lock measurement, record key) → commit → PerformanceService consistent read → resource. Edit/delete: version precondition under lock, active state check, validate destination, mutate, commit, recalculate. Schedule target: resolve current period end, replace pending, keep history. Timezone: effective next local day, coordinate pending targets atomically. Dashboard: capture now once, batch habits/histories, evaluate shared domain engines, global mean, apply filters, serialize. Analytics: resolve filters, retrieve entry and full-period inputs, compute using domain, serialize.

## Cross-cutting patterns
MVC, Service Layer, Active Record, Query Object, DTO, immutable Value Object, Strategy predicates, Transformer, Middleware, optimistic locking, transaction unit-of-work concept. Constructor DI; interfaces only when useful (Clock, interchangeable external adapter). Lock order user → key → habits ascending ID → dependent records; short write transactions. Scheduler removes expired keys; no jobs to reset progress or activate targets/timezones. Password recovery email may be synchronous or queued after commit. Request ID distinct from idempotency key. Redact secrets and personal notes. Environment secrets only in .env; config/habits.php holds stable business definitions and tunable operational limits. Scale horizontally with shared sessions and consistent secrets; introduce cache, materialized aggregates, workers or replicas only after measurement. No claims of tested capacity.
