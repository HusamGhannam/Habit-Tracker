# REST API V1.0

37 application endpoints, base `/api/v1`, HTTPS, JSON, snake_case. Same-site first-party Sanctum cookie sessions; framework GET /sanctum/csrf-cookie before stateful writes, send X-XSRF-TOKEN with credentials. All operations authenticated except register/login/forgot/reset. No trusted user_id supplied by clients. Explicit UTC/offset ISO timestamps, decimal strings, percentage JSON numbers. Resource IDs positive integers. OpenAPI companion specifies proposed wire shapes; check decision register before coding unresolved details.

## Registry
| Module | Method | Path | Purpose | UC |
|---|---|---|---|---|
| Authentication | POST | `/auth/register` | Register | UC-01 |
| Authentication | POST | `/auth/login` | Login | UC-02 |
| Authentication | POST | `/auth/logout` | Logout | UC-03 |
| Authentication | POST | `/auth/forgot-password` | Request password recovery | UC-04 |
| Authentication | POST | `/auth/reset-password` | Reset password | UC-04 |
| Account | GET | `/me` | Profile | UC-05 |
| Account | PATCH | `/me` | Update profile | UC-05 |
| Account | PUT | `/me/password` | Change password | UC-05 |
| Account | PUT | `/me/timezone` | Schedule timezone | UC-05 |
| Account | GET | `/me/timezone-history` | Timezone history | UC-05 |
| Habits | GET | `/habits` | List habits | UC-10 |
| Habits | POST | `/habits` | Create habit | UC-06 |
| Habits | GET | `/habits/{habit}` | Habit details | UC-18 |
| Habits | PATCH | `/habits/{habit}` | Edit habit | UC-07 |
| Habits | POST | `/habits/{habit}/archive` | Archive habit | UC-09 |
| Habits | POST | `/habits/{habit}/restore` | Restore habit | UC-11 |
| Habits | PUT | `/habits/order` | Reorder habits | UC-12 |
| Habits | GET | `/habits/{habit}/status-history` | Status history | UC-18 |
| Targets | GET | `/habits/{habit}/targets` | Target history | UC-18 |
| Targets | PUT | `/habits/{habit}/pending-target` | Schedule target | UC-08 |
| Entries | POST | `/habits/{habit}/entries` | Register entry | UC-13 |
| Entries | GET | `/habits/{habit}/entries` | Habit activity history | UC-19 |
| Entries | GET | `/entries` | All activity history | UC-19 |
| Entries | GET | `/entries/{entry}` | Entry details | UC-19 |
| Entries | PATCH | `/entries/{entry}` | Edit entry | UC-14 |
| Entries | DELETE | `/entries/{entry}` | Delete entry | UC-15 |
| Dashboard | GET | `/dashboard` | Dashboard | UC-16 |
| Dashboard | GET | `/habits/{habit}/progress` | Current progress | UC-18 |
| Dashboard | GET | `/habits/{habit}/streaks` | Streaks | UC-18 |
| Dashboard | GET | `/habits/{habit}/periods` | Historical periods | UC-20 |
| Analytics | GET | `/analytics/overview` | Overview | UC-21 |
| Analytics | GET | `/analytics/habits` | Habit comparison | UC-24 |
| Analytics | GET | `/analytics/habits/{habit}` | Individual analytics | UC-22 |
| Analytics | GET | `/analytics/trends` | Trends | UC-22 |
| Analytics | GET | `/analytics/heatmap` | Heatmap | UC-23 |
| Analytics | GET | `/analytics/behavior` | Behavioral patterns | UC-25 |
| Analytics | GET | `/analytics/comparison` | Previous range comparison | UC-24 |

## Semantics
Create habit accepts definition plus initial target; backend sets start, status and owner. Entry create accepts amount, optional performed_at and note; defaults timestamp once on first successful operation. Creation requires Idempotency-Key UUID; scope user+key, fingerprint method/operation/path + canonical input including omitted/default distinction. Same key/payload returns 200 with replay flag and latest representation, original resource identifier; different payload 409; deleted resource 410; seven-day protection. First creation 201. Replay check before mutable business checks; no repeated writes. Entry edit/delete return updated habit summary; DELETE requires If-Match entry ETag, GET entry returns ETag. Other version-protected mutations use body version; stale 409, absent 428. Return 412 on stale If-Match. Logout 204. No habit deletion route. Target effective date server controlled. Archived habits no live progress; read historical records. Dashboard summary all active habits even when cards filtered; zero active => null overall progress. Completed filter includes exceeded.

History: cursor, limit default 20 max 100 proposed, from/to inclusive local dates, sort newest/oldest by performed_at then id, include_archived, habit_id on all-history only. Cursor opaque, tied to filter and owner, not a snapshot. Analytics range last_7_days,last_30_days,last_90_days,this_month,this_year,all_time,custom; custom from/to required; include_archived default true; habit_id where applicable, bucket day/week/month for trends; mode activity/performance for heatmap (performance requires habit). Range resolves against historical zone segments; no overlap or double counting. Periods fully contained for historical rates; ongoing and partial activity included in raw counts. Compare preceding equivalent range, all_time comparison unavailable. Missing metrics/deltas null. Date range limits and trend buckets need verification.

## Responses
Success {data: ..., meta?: ...}; 204 empty. Error {error:{code,message,details?,fields?}}; fields maps input names to arrays of messages. Return 404 for missing or foreign-owned resources. Standard statuses 200,201,204,400 malformed/key required,401 unauthenticated,403 forbidden,404 not found,409 conflict,410 processed resource deleted,412 failed If-Match,422 validation,428 version required,429 throttled,500 unexpected,503 temporary failure. Normalize CSRF errors (proposed 419). Codes: VALIDATION_FAILED, UNAUTHENTICATED, RESOURCE_NOT_FOUND, HABIT_ARCHIVED, UNIT_LOCKED, INVALID_AMOUNT_PRECISION, FUTURE_ACTIVITY, ACTIVITY_BEFORE_HABIT_START, ACTIVITY_DURING_ARCHIVAL, VERSION_CONFLICT, PRECONDITION_FAILED, VERSION_REQUIRED, IDEMPOTENCY_KEY_REQUIRED, IDEMPOTENCY_KEY_CONFLICT, PROCESSED_RESOURCE_DELETED, INVALID_DATE_RANGE, RATE_LIMIT_EXCEEDED. No stack traces or SQL errors.

## Example
POST /habits/12/entries with key and {"amount":"3"} returns 201 with data.entry and data.habit_summary; progress amount "7", target "10", remaining "3", percentage 70, status in_progress. Summary uses a single evaluation time; the entry is committed before derived reads. A network failure after commit must not duplicate creation.

## Security and operational proposals
Login 5/min account+IP, registration 5/min IP, recovery 3/min, reads 120/min user, mutations 60/min user, analytics 30/min user. Test and refine; layered abuse controls for login. Secure HTTP-only session cookie, CSRF, session regeneration, generic recovery acknowledgement. Avoid unnecessary secret logging. No public tokens or third-party integration in V1.
