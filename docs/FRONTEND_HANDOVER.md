# Small Steps Frontend — Engineering Handover Guide

## 1. Release Classification & Honest Scope

The `frontend/` package is an **interactive React + TypeScript + Vite PWA user interface prepared for Laravel Sanctum integration** covering all approved features in `docs/01`–`09`, `docs/frontend full plan.md`, and `docs/openapi.yaml`.

- **Verified locally**: Static type safety (`tsc --noEmit`), strict linting (`eslint --max-warnings 0` including layer boundaries), formatting (`prettier --check`), OpenAPI schema sync (`npm run api:check`), Vitest unit and React Testing Library integration suites using isolated `src/mocks/*` fixtures, and production Vite bundle + Workbox SW compilation (`NODE_ENV=production npm run build`).
- **Not yet verified against live infrastructure**: Live HTTP cookies/CSRF round-trips against a running Laravel + PostgreSQL instance, Playwright execution in this build container, and real iPhone Safari home-screen installation. Section 7 lists the exact live-environment verification checklist required prior to deployment.

---

## 2. Layered Module Architecture

```
frontend/
├── public/icons/             # BrandMark PWA & Apple touch icon assets (SVG + 180/192/512/maskable PNG)
├── src/
│   ├── app/                  # AppProviders, AuthSessionProvider wiring, ProtectedRouteBoundary, layouts, routes
│   ├── components/           # Reusable UI primitives, Navigation, Feedback, Forms (TimezoneSelector, FormFieldError)
│   ├── config/               # Validated public env reader (VITE_API_BASE_URL, VITE_API_TIMEOUT_MS, DEV_LARAVEL_ORIGIN)
│   ├── features/
│   │   ├── account/          # Profile summary, account form, /me, /me/password, /me/timezone* adapters
│   │   ├── analytics/        # Analytics overview, habit analytics, trends, comparisons, heatmaps, behavior
│   │   ├── auth/             # Login, Register, ForgotPassword, ResetPassword, SessionExpiredNotice, PasswordInput
│   │   ├── dashboard/        # Main dashboard, overall progress, filters, habit grid
│   │   ├── entries/          # QuickLogSheet, historical timestamp picker, activity edit/delete sheets
│   │   ├── habits/           # HabitCard, Create/Edit forms, HabitDetails, Target scheduling, Archived habits, Reorder
│   │   ├── history/          # Global activity timeline, date filters, period-grouped views
│   │   └── settings/         # Settings hub, Profile, Password, Timezone scheduling & history, Appearance
│   ├── hooks/                # Shared hooks (useTheme, etc.)
│   ├── lib/
│   │   ├── api/              # createApiClient(), csrf.ts, errors.ts, generated/schema.ts
│   │   ├── auth/             # session.tsx (AuthSessionProvider), redirect.ts (open-redirect blocker)
│   │   ├── color/            # Dynamic HabitCard accessible luminance/tint palette engine
│   │   ├── format/           # Timezone-aware date/interval formatters & number formatters
│   │   ├── icons/            # BrandMark & curated Lucide habit icons
│   │   ├── measurement/      # Exact scaled decimal arithmetic & predefined measurement units
│   │   ├── query/            # TanStack Query client (mutation retry: false)
│   │   ├── timezones/        # Runtime Intl.supportedValuesOf IANA catalog & offset helpers
│   │   └── validation/       # Typed Zod-to-React-Hook-Form resolver helper
│   ├── mocks/                # Development-only dynamic fixtures (stripped in production via import.meta.env.DEV)
│   └── styles/               # tokens.css & Tailwind v4 globals.css
└── tests/                    # unit/, integration/, and e2e/
```

**ESLint architectural enforcement (`frontend/eslint.config.js`)**:
- `src/{components,lib,config,hooks,types}/**/*` cannot import from `src/features/**` or `src/app/**`.
- Only `src/lib/api/**` may import `axios` directly.

---

## 3. Complete Route Inventory

| Route | Layout / Boundary | Auth Required | Screen / Responsibility |
| --- | --- | --- | --- |
| `/` | Root index redirect | No | Redirects to `/habits` in DEV, `/login` in production builds |
| `/login` | `AuthLayout` | Guest | Email + password sign in, expired banner, safe `redirectTo` navigation |
| `/register` | `AuthLayout` | Guest | Name, email, password (12+ chars), confirmation, initial IANA timezone |
| `/forgot-password` | `AuthLayout` | Guest | Non-enumerating recovery email submission |
| `/reset-password` | `AuthLayout` | Guest | Token + email capture & immediate URL scrub, password reset, link to `/login` |
| `/habits` | `ProtectedRouteBoundary` + `AppShell` | Yes | Main Dashboard, overall progress, filters, signature `HabitCard`, Quick Log, Reorder |
| `/habits/new` | `ProtectedRouteBoundary` + `FocusedWorkflowLayout` | Yes | Create Habit with measurement lock preview & `Idempotency-Key` |
| `/habits/:habitId` | `ProtectedRouteBoundary` + `AppShell` | Yes | Habit Details, current period, dual streaks, pending target scheduling, archive |
| `/habits/:habitId/edit` | `ProtectedRouteBoundary` + `FocusedWorkflowLayout` | Yes | Edit metadata, color/icon; measurement controls locked after first entry |
| `/habits/archived` | `ProtectedRouteBoundary` + `AppShell` | Yes | Read-only archived habits list and Restore flow |
| `/history` | `ProtectedRouteBoundary` + `AppShell` | Yes | Global entry timeline, period-grouped view, date filters, edit/delete corrections |
| `/analytics` | `ProtectedRouteBoundary` + `AppShell` (lazy) | Yes | Portfolio overview KPIs, trends chart, comparison table, heatmap, behavior timing |
| `/analytics/habits/:habitId` | `ProtectedRouteBoundary` + `AppShell` (lazy) | Yes | Individual habit performance analytics, frequency heatmap, effort & target history |
| `/settings` | `ProtectedRouteBoundary` + `AppShell` | Yes | Grouped settings hub, `ProfileSummary`, install guide, verified Sign Out |
| `/settings/profile` | `ProtectedRouteBoundary` + `AppShell` | Yes | Versioned Name & Email editing with 409 conflict reload |
| `/settings/password` | `ProtectedRouteBoundary` + `AppShell` | Yes | Current + new password change with `/me` version re-sync |
| `/settings/timezone` | `ProtectedRouteBoundary` + `AppShell` | Yes | Active timezone, delayed midnight scheduling modal, chronological timezone history |
| `/settings/appearance` | `ProtectedRouteBoundary` + `AppShell` | Yes | Local Light / Dark / System selector & token surface preview |
| `/design-system` | `RootLayout` (`DEV` only) | Dev | UI component gallery omitted from production builds |
| `*` | Standalone | No | Session-aware `NotFoundPage` returning to `/habits` or `/login` |

---

## 4. Use-Case Coverage Matrix (UC-01 through UC-25)

| Use Case | Backend Feature | Frontend Screen(s) & Hook(s) | Status |
| --- | --- | --- | --- |
| `UC-01` Register | `POST /auth/register` | `RegisterPage`, `TimezoneSelector`, `useRegister` | Implemented (UI + Mock + Live Adapter) |
| `UC-02` Login | `POST /auth/login` | `LoginPage`, `SessionExpiredNotice`, `useLogin` | Implemented (UI + Mock + Live Adapter) |
| `UC-03` Logout | `POST /auth/logout` | `SettingsPage` dialog, `useLogout` (verified vs uncertain reconciliation) | Implemented (UI + Mock + Live Adapter) |
| `UC-04` Reset password | `POST /auth/forgot-password`, `POST /auth/reset-password` | `ForgotPasswordPage`, `ResetPasswordPage` (URL scrub + post-reset `/login`) | Implemented (UI + Mock + Live Adapter) |
| `UC-05` Account settings | `GET/PATCH /me`, `PUT /me/password`, `PUT /me/timezone`, `GET /me/timezone-history` | `SettingsPage`, `ProfileSettingsPage`, `ChangePasswordPage`, `TimezoneSettingsPage`, `AppearanceSettingsPage` | Implemented (UI + Mock + Live Adapter) |
| `UC-06` Create habit | `POST /habits` (`Idempotency-Key`) | `CreateHabitPage`, `HabitForm`, `useHabitMutations` | Implemented (UI + Mock + Live Adapter) |
| `UC-07` Edit habit | `PATCH /habits/{habit}` (`version`) | `EditHabitPage`, `HabitForm` (locked measurement UX) | Implemented (UI + Mock + Live Adapter) |
| `UC-08` Change target | `PUT /habits/{habit}/pending-target` | `TargetManager`, `PendingTargetBanner` | Implemented (UI + Mock + Live Adapter) |
| `UC-09` Archive habit | `POST /habits/{habit}/archive` | `ArchiveHabitDialog`, `HabitDetailsPage` | Implemented (UI + Mock + Live Adapter) |
| `UC-10` View archived habits | `GET /habits?status=archived` | `ArchivedHabitsPage`, `ArchivedHabitCard` | Implemented (UI + Mock + Live Adapter) |
| `UC-11` Restore habit | `POST /habits/{habit}/restore` | `ArchivedHabitsPage`, `RestoreHabitDialog` | Implemented (UI + Mock + Live Adapter) |
| `UC-12` Reorder habits | `PUT /habits/order` (`version`) | `HabitOrderDialog` on `DashboardPage` | Implemented (UI + Mock + Live Adapter) |
| `UC-13` Register entry | `POST /habits/{habit}/entries` (`Idempotency-Key`) | `QuickLogSheet`, `UnusualAmountConfirmDialog` | Implemented (UI + Mock + Live Adapter) |
| `UC-14` Edit entry | `PATCH /entries/{entry}` (`version`) | `EditEntryDialog`, `HistoryPage` / `HabitDetailsPage` | Implemented (UI + Mock + Live Adapter) |
| `UC-15` Delete entry | `DELETE /entries/{entry}` (`version`) | `DeleteEntryDialog`, `HistoryPage` / `HabitDetailsPage` | Implemented (UI + Mock + Live Adapter) |
| `UC-16` View dashboard | `GET /dashboard` | `DashboardPage`, `OverallProgress`, `HabitCard` | Implemented (UI + Mock + Live Adapter) |
| `UC-17` Filter dashboard | `GET /dashboard?period=...&completion=...` | `DashboardFilters`, `useDashboard` | Implemented (UI + Mock + Live Adapter) |
| `UC-18` Habit details | `GET /habits/{habit}` + progress/streaks/targets/status | `HabitDetailsPage` & subcomponents | Implemented (UI + Mock + Live Adapter) |
| `UC-19` Activity history | `GET /entries`, `GET /habits/{habit}/entries`, `GET /entries/{entry}` | `HistoryPage`, `ActivityHistoryList`, `EntryDetailsDialog` | Implemented (UI + Mock + Live Adapter) |
| `UC-20` Historical periods | `GET /habits/{habit}/periods` | `PeriodHistorySection`, `PeriodCard` | Implemented (UI + Mock + Live Adapter) |
| `UC-21` Analytics overview | `GET /analytics/overview`, `GET /analytics/habits`, `GET /analytics/trends` | `AnalyticsPage`, KPI cards, `TrendsSection` | Implemented (UI + Mock + Live Adapter) |
| `UC-22` Individual analytics | `GET /analytics/habits/{habit}` | `HabitAnalyticsPage` | Implemented (UI + Mock + Live Adapter) |
| `UC-23` Heatmap | `GET /analytics/heatmap` | `ActivityHeatmapSection`, `PeriodPerformanceHeatmapSection` | Implemented (UI + Mock + Live Adapter) |
| `UC-24` Performance comparison | `GET /analytics/comparison` | `CrossHabitComparisonSection` (equal-weight normalized %, no cross-unit sums) | Implemented (UI + Mock + Live Adapter) |
| `UC-25` Behavioral patterns | `GET /analytics/behavior` | `BehaviorInsightsSection` | Implemented (UI + Mock + Live Adapter) |

---

## 5. Complete Backend Endpoint Readiness Matrix (37 OpenAPI Operations + CSRF)

| Method | Endpoint | Frontend API Module | Query Key / Invalidation & Error Handling |
| --- | --- | --- | --- |
| `GET` | `/sanctum/csrf-cookie` | `lib/api/csrf.ts` | Deduplicated in-flight promise; refreshes before stateful auth/account ops and once on `419` |
| `POST` | `/api/v1/auth/register` | `features/auth/api/authApi.ts` | Establishes authenticated session (`origin: 'backend'`), handles `422` (`email`, `timezone`), `429` |
| `POST` | `/api/v1/auth/login` | `features/auth/api/authApi.ts` | Confirms session, handles `401`, `422`, `429`; strictly `{ email, password }` |
| `POST` | `/api/v1/auth/logout` | `features/auth/api/authApi.ts` | Clears memory caches & broadcasts `logout`; `401`/`419` treated as signed out; network failure triggers session reconciliation |
| `POST` | `/api/v1/auth/forgot-password` | `features/auth/api/authApi.ts` | Generic non-enumerating success state, handles `429`, `503` |
| `POST` | `/api/v1/auth/reset-password` | `features/auth/api/authApi.ts` | Scrubs `?token`/`?email` from URL; routes user to `/login` on success; handles `422` expired token |
| `GET` | `/api/v1/me` | `lib/auth/session.tsx`, `features/account/api/accountApi.ts`, `features/habits/api/habitsApi.ts`, `features/dashboard/api/dashboardApi.ts` | `['auth', 'me']` & `['account', 'profile']`; fail-closed session gate + `version` sync |
| `PATCH` | `/api/v1/me` | `features/account/api/accountApi.ts` | Sends `{ name?, email?, version }`; invalidates `/me`, `['account']`, `['dashboard']`; handles `409` reload & `422` |
| `PUT` | `/api/v1/me/password` | `features/account/api/accountApi.ts` | Sends `{ current_password, password, password_confirmation, version }`; invalidates & refetches `/me` to refresh `version` |
| `PUT` | `/api/v1/me/timezone` | `features/account/api/accountApi.ts` | Sends `{ timezone, version }`; invalidates `/me`, `timezone-history`, `dashboard`, `habits`, `entries`, `history`, `analytics` |
| `GET` | `/api/v1/me/timezone-history` | `features/account/api/accountApi.ts` | `['account', 'timezone-history']`; classifies Past/Active/Scheduled via single `meta.calculated_at` instant |
| `GET` | `/api/v1/habits` | `features/habits/api/habitsApi.ts` | Active & archived habit lists (`status`, pagination, `ArchivedHabitsPage`) |
| `POST` | `/api/v1/habits` | `features/habits/api/habitsApi.ts` | Persistent `Idempotency-Key` UUID across retries; invalidates `dashboard` & `habits` |
| `GET` | `/api/v1/habits/{habit}` | `features/habits/api/habitsApi.ts` | Individual habit details & `unit_locked` status (`404` handled cleanly) |
| `PATCH` | `/api/v1/habits/{habit}` | `features/habits/api/habitsApi.ts` | Sends habit `version`; handles `409 VERSION_CONFLICT` reload & `422` |
| `POST` | `/api/v1/habits/{habit}/archive` | `features/habits/api/habitsApi.ts` | Sends habit `version`; invalidates `dashboard`, `habits`, `analytics` |
| `POST` | `/api/v1/habits/{habit}/restore` | `features/habits/api/habitsApi.ts` | Sends habit `version`; invalidates `dashboard`, `habits`, `analytics` |
| `PUT` | `/api/v1/habits/order` | `features/habits/api/habitsApi.ts` | Sends user order `version` (`habit_ids`, `version`); handles `409` reload |
| `GET` | `/api/v1/habits/{habit}/status-history` | `features/habits/api/habitsApi.ts` | Chronological active/archived events in `HabitDetailsPage` |
| `GET` | `/api/v1/habits/{habit}/targets` | `features/habits/api/targetApi.ts` | Target validity timeline in `HabitDetailsPage` & `HabitAnalyticsPage` |
| `PUT` | `/api/v1/habits/{habit}/pending-target` | `features/habits/api/targetApi.ts` | Schedules delayed target transition using habit `version`; handles `409` & `422` |
| `POST` | `/api/v1/habits/{habit}/entries` | `features/entries/api/entriesApi.ts` | `Idempotency-Key` UUID per logging intent; unusual-amount confirmation threshold; zoned timestamp resolver |
| `GET` | `/api/v1/habits/{habit}/entries` | `features/entries/api/entriesApi.ts` | Per-habit entries feed & recent entries in `HabitDetailsPage` |
| `GET` | `/api/v1/entries` | `features/history/api/historyApi.ts` | Paginated global activity history with habit & local date-range filters |
| `GET` | `/api/v1/entries/{entry}` | `features/entries/api/entriesApi.ts` | Individual entry detail view & initial edit hydration |
| `PATCH` | `/api/v1/entries/{entry}` | `features/entries/api/entriesApi.ts` | Versioned activity amount/timestamp/note correction (`409` conflict handling) |
| `DELETE` | `/api/v1/entries/{entry}` | `features/entries/api/entriesApi.ts` | Versioned deletion + recalculation invalidation (`dashboard`, `habits`, `history`, `analytics`) |
| `GET` | `/api/v1/dashboard` | `features/dashboard/api/dashboardApi.ts` | Overall summary (`weighted equally`), filters (`period`, `completion`), `HabitCard` list |
| `GET` | `/api/v1/habits/{habit}/progress` | `features/habits/api/habitMetricsApi.ts` | Current period progress in `HabitDetailsPage` |
| `GET` | `/api/v1/habits/{habit}/streaks` | `features/habits/api/habitMetricsApi.ts` | Dual streaks (`streak`, `perfect_streak`, secured/at-risk/provisional) |
| `GET` | `/api/v1/habits/{habit}/periods` | `features/habits/api/habitMetricsApi.ts` | Historical period resolution (`eligible`, `ineligibility_reasons`, uncapped `%`) |
| `GET` | `/api/v1/analytics/overview` | `features/analytics/api/analyticsApi.ts` | Portfolio KPIs (`eligible_periods`, participation/completion rates, normalized average) |
| `GET` | `/api/v1/analytics/habits` | `features/analytics/api/analyticsApi.ts` | Habit breakdown list in `AnalyticsPage` |
| `GET` | `/api/v1/analytics/habits/{habit}` | `features/analytics/api/analyticsApi.ts` | Individual habit effort totals (exact unit), streaks, and normalized progress |
| `GET` | `/api/v1/analytics/trends` | `features/analytics/api/analyticsApi.ts` | Multi-bucket trend chart & accessible table alternative |
| `GET` | `/api/v1/analytics/heatmap` | `features/analytics/api/analyticsApi.ts` | Activity & period performance heatmaps (`max_cells <= 366` guard) |
| `GET` | `/api/v1/analytics/behavior` | `features/analytics/api/analyticsApi.ts` | Time-of-day / day-of-week activity distribution & tie-aware peak summary |
| `GET` | `/api/v1/analytics/comparison` | `features/analytics/api/analyticsApi.ts` | Current vs previous period comparison per habit without cross-unit effort totals |

---

## 6. Security, Session & PWA Guarantees

1. **Fail-Closed Production Auth**: `AuthSessionProvider` boots into `'checking'` and requests `/api/v1/me` when `import.meta.env.DEV === false`. `ProtectedRouteBoundary` blocks `<Outlet />` during `'checking'`, `'unknown'`, `'error'`, `'unauthenticated'`, and `'expired'` states.
2. **Open-Redirect Prevention**: `validateSafeReturnPath()` rejects `http(s):`, `//`, backslashes, control characters, `/api/*`, `/sanctum/*`, and guest auth routes (`/login`, `/register`, `/forgot-password`, `/reset-password`).
3. **Reset Token Privacy**: `ResetPasswordPage` reads `?token` and `?email` once on mount and scrubs `window.location.search` immediately via `window.history.replaceState`. Neither `localStorage` nor `sessionStorage` stores tokens or session credentials.
4. **Cross-Tab Sync & Bfcache Revalidation**: `BroadcastChannel('small-steps:auth-sync')` clears in-memory TanStack Query caches (`purgePrivateCache()`) on logout across open tabs; `pageshow` (`event.persisted`) revalidates `/me` in production when restored from browser back-forward cache.
5. **PWA Cache Isolation**: `vite-plugin-pwa` builds `dist/sw.js` with `runtimeCaching: []` and `navigateFallbackDenylist` excluding `/api`, `/sanctum`, and auth paths so private user data is never cached by the Service Worker.

---

## 7. Pre-Launch Live Integration Checklist

Before deploying to production, complete these live-environment checks with a running Laravel + PostgreSQL backend:

1. **Sanctum & CORS/Cookie Smoke**: Verify `GET /sanctum/csrf-cookie` returns `204` (`XSRF-TOKEN` cookie), unauthenticated `GET /api/v1/me` returns `401`, and `POST /api/v1/auth/login` establishes a persistent `HttpOnly` session cookie across hard reload.
2. **Account Lifecycle**: Run real register, login, wrong-password/429 lockouts, forgot/reset password email delivery, profile update + duplicate email + 409 conflict, password change + session re-sync, timezone scheduling + history, and sign out.
3. **Habit & Activity Write Safety**: Verify `Idempotency-Key` replay protection on habit creation and activity logging, locked measurement fields after first activity, and `409` conflict handling on edit/delete/archive/restore/reorder.
4. **Playwright & Physical Device Checks**: Run `npm --prefix frontend run test:e2e` against `vite preview` proxied to Laravel, test standalone PWA installation and safe-area layout on iOS Safari (`Add to Home Screen`) and Chrome Android, and validate Lighthouse PWA + Accessibility scores.
