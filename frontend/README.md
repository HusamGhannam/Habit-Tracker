# Small Steps frontend

Small Steps is the React, TypeScript, and Vite Progressive Web App (PWA) frontend for Habit Tracker. It implements all user-facing phases (Phases 01–12) as an interactive UI prepared for Laravel Sanctum integration. Laravel remains the sole authority for persistence, streak/progress calculations, timezone scheduling, idempotency, optimistic concurrency, and authorization.

## Architecture

| Directory                               | Responsibility                                                                                              |
| --------------------------------------- | ----------------------------------------------------------------------------------------------------------- |
| `src/app`                               | Application providers, React Router composition, route boundaries, and layouts                              |
| `src/features/auth`                     | Sign in, registration, forgot password, reset password, and logout state hooks                              |
| `src/features/account`                  | Account profile queries/mutations, password update, and profile summary                                     |
| `src/features/settings`                 | Grouped settings hub, profile/password/timezone/appearance screens, and timezone history                    |
| `src/features/dashboard`                | Main dashboard, overall summary, frequency/completion filters, and quick-log orchestration                  |
| `src/features/habits`                   | Habit creation/editing, signature `HabitCard`, detail workspace, target scheduling, archival                |
| `src/features/entries`                  | Quick-log sheet, historical timestamp resolution, activity editing, and deletion                            |
| `src/features/history`                  | Chronological activity timeline, period-grouped view, and date-range inspection                             |
| `src/features/analytics`                | Overview KPIs, completion trends, cross-habit comparisons, heatmaps, and timing patterns                    |
| `src/components`                        | Shared UI primitives, forms, feedback alerts, navigation, and chart shells                                  |
| `src/lib`                               | Axios client, Sanctum CSRF coordinator, session state, redirect guards, timezone & decimal utilities        |
| `src/config`, `src/styles`, `src/hooks` | Validated public env config, semantic light/dark design tokens, and shared hooks                            |
| `src/mocks`                             | Development-only (`import.meta.env.DEV`) stateful fixtures stripped from production builds                  |
| `tests`                                 | Vitest unit/integration tests and Playwright browser smoke tests                                            |
| `public/icons`                          | PWA app icons (`icon.svg`, `icon-192.png`, `icon-512.png`, `icon-maskable-512.png`, `apple-touch-icon.png`) |

## Local development

Use Node.js 24.22.3 from `.nvmrc` (or Node.js 22.13+). Run commands from `frontend/` (or via `npm --prefix frontend ...` from the repository root):

```sh
npm ci --ignore-scripts
cp .env.example .env.local
npm run dev
```

- **Development preview (`import.meta.env.DEV === true`)**: Route adapters delegate to `src/mocks/*` so every workflow, scenario toggle, and state transition can be exercised without a database, while keeping authentication/session screens, redirects, CSRF hooks, and error flows testable.
- **Production build (`import.meta.env.DEV === false`)**: Vite statically tree-shakes `src/mocks/*` out of `dist/`, starts `AuthSessionProvider` in `'checking'` status against `GET /api/v1/me`, and enforces fail-closed rendering via `ProtectedRouteBoundary`.
- **Laravel proxy**: Vite proxies `/api` and `/sanctum` to `DEV_LARAVEL_ORIGIN` (default `http://127.0.0.1:8000`). Configure `SANCTUM_STATEFUL_DOMAINS`, same-origin cookies, and `APP_URL` when pairing with a live Laravel server.
- **Security**: No credentials, reset tokens, or private API responses are persisted in `localStorage`, `sessionStorage`, or Workbox caches (`runtimeCaching: []`, `navigateFallbackDenylist` blocks `/api`, `/sanctum`, and auth routes). Only the non-sensitive `small-steps:theme` appearance preference is stored locally.

## Checks and build

```sh
npm run typecheck
npm run lint
npm run format:check
npm run api:check
npm run test:unit
npm run test:integration
npm run build
npx playwright install chromium
npm run test:e2e
```

For contract updates, modify `docs/openapi.yaml` in the approved workflow and regenerate types with `npm run api:generate`.
