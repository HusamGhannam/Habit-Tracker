# Frontend coding instructions

Follow the repository [AGENTS.md](../AGENTS.md). Read the [frontend plan](<../docs/frontend full plan.md>), the [OpenAPI contract](../docs/openapi.yaml), the [frontend implementation status](../docs/FRONTEND_IMPLEMENTATION_STATUS.md), and the [frontend handover guide](../docs/FRONTEND_HANDOVER.md) before modifying frontend code. Keep Laravel authoritative for calculations, business rules, and authorization.

- Keep `src/app` for composition, `src/features` for feature workflows, `src/components` for shared UI, and `src/lib` for infrastructure. Shared modules (`src/{components,lib,config,hooks,types}`) must stay independent of `src/app` and `src/features`, and only `src/lib/api/**` may import `axios`.
- Access Laravel through `createApiClient()` and `executeWithCsrfRecovery()` (for auth/account cookie flows) and use TanStack Query for server state with automatic mutation retries disabled. Regenerate contract types via `npm run api:generate` whenever `docs/openapi.yaml` changes.
- Keep `AuthSessionProvider` and `ProtectedRouteBoundary` fail-closed in production: never render private screens or fire user-scoped queries before `/api/v1/me` verifies an authenticated session. Keep reset tokens out of browser storage and scrub query parameters immediately on `/reset-password`.
- Keep development fixtures strictly isolated inside `src/mocks/*` behind `import.meta.env.DEV` dynamic imports so production builds strip all mock code.
- Preserve approved version-locking (`version` on user/habit/entry mutations), `Idempotency-Key` UUID persistence across retries, exact decimal arithmetic, IANA timezone boundaries, and empty Workbox `runtimeCaching` with auth/API denylists.
- Run `npm run format:check`, `npm run typecheck`, `npm run lint`, `npm run api:check`, `npm test -- --run`, and `NODE_ENV=production npm run build` after changes, and report actual verified results without exaggeration.
