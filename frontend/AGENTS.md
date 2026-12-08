# Frontend coding instructions

Follow the repository [AGENTS.md](../AGENTS.md). Read the [frontend plan](<../docs/frontend full plan.md>), the [OpenAPI contract](../docs/openapi.yaml), and the [frontend implementation status](../docs/FRONTEND_IMPLEMENTATION_STATUS.md) before implementing a feature. Keep Laravel authoritative for calculations, business rules, and authorization.

- Use `src/app` for composition, `src/features` for feature workflows, `src/components` for shared UI, and `src/lib` for infrastructure. Shared code must stay independent of app composition and features. Expose explicit feature APIs when another feature needs to use them.
- Access Laravel through the centralized Axios client and use TanStack Query for server state. Keep local form state separate. Generate contract types with `npm run api:generate` and keep the source OpenAPI contract authoritative.
- Use the verified Sanctum session and CSRF flow. Keep credentials, recovery tokens, and private API data out of browser storage, service worker caches, and logs. Laravel must confirm the session before any authenticated UI or user-scoped query appears.
- Follow the approved version and idempotency rules. Keep a creation intent’s UUID stable across a retry. User actions decide whether to retry writes. Offline writes are outside V1.
- Use semantic tokens and accessible controls. Check keyboard navigation, focus, light and dark contrast, and mobile viewport behavior. Keep mocked data in test fixtures.
- Run `npm run typecheck`, `npm run lint`, `npm run api:check`, and the applicable tests before committing. Update the implementation status with actual results.
