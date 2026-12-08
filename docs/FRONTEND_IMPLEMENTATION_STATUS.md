# Frontend implementation status

## Foundation

The React scaffold lives in `frontend/` on `feature/frontend-v1`, based on the completed backend and the published frontend plan. The repository-root Laravel package, Vite setup, routes, configuration, and database schema remain as they were.

- `src/app` owns composition, routing, layouts, and the Query provider and error boundary. `src/features` reserves the ten feature modules. `src/components` and `src/lib` hold reusable UI and infrastructure. ESLint restricts direct Axios imports to the API layer and keeps shared modules independent of app and feature composition.
- The scaffold includes sign-in, registration, password recovery and reset, dashboard, habit detail, history, analytics, settings, and fallback routes. Protected paths display static placeholders and make zero private API requests. A verified session will be required when those features are integrated.
- The Axios client uses the relative `/api/v1` base and Sanctum cookie and CSRF settings. Vite proxies `/api` and `/sanctum` in development. TypeScript contract types come from `docs/openapi.yaml` and have a drift check. TanStack Query keeps server state in memory and disables automatic mutation retries.
- Tailwind and shadcn/ui foundations use the plan’s provisional light and dark tokens, system typography, and visible focus. Small Steps is the provisional brand. Vite generates the manifest and static precache bundle with registration deferred. The icon directory is reserved for approved assets.

## Locked dependencies

The package supports Node 22.13+ on the 22 line and Node 24. The verified runtime and `.nvmrc` pin are Node 24.22.3 with npm 11.19.1. The frontend lockfile records exact versions, including the following direct packages.

| Area | Locked versions |
| --- | --- |
| Runtime and build | React and React DOM 19.3.1, TypeScript 5.9.3, Vite 8.4.2, Vite React plugin 6.3.1 |
| Styling | Tailwind CSS and its Vite plugin 4.3.5, Lucide 0.577.0, class-variance-authority 0.7.1, clsx 2.1.1, tailwind-merge 3.7.3 |
| Routing and data | React Router 7.18.7, TanStack Query 5.108.7, Axios 1.22.0, openapi-typescript 7.13.0 |
| Forms and charts | React Hook Form 7.93.0, Zod 4.6.7, Recharts 3.11.3, React Is 19.3.1 |
| PWA | Vite PWA plugin 1.3.0, Workbox Build 7.4.1 |
| Quality tooling | ESLint 10.16.0, typescript-eslint 8.75.0, Prettier 3.10.2 |
| Tests | Vitest 4.1.12, React Testing Library 16.3.3, jsdom 28.1.0, Playwright 1.65.2 |

The lockfile overrides Workbox’s transitive `glob` to the patched 15.x line. A clean install and PWA build verified the override, and `npm audit --audit-level=moderate` reported zero vulnerabilities.

## Verification

| Check | Result |
| --- | --- |
| Clean `npm ci --ignore-scripts` | Passed |
| `npm run typecheck`, `npm run lint`, `npm run format:check`, `npm run api:check` | Passed |
| `npm run test:unit` and `npm run test:integration` | Passed, 9 unit and 10 integration tests |
| `npm run build` | Passed, including manifest and service worker generation |
| `PLAYWRIGHT_CHROMIUM_EXECUTABLE=/usr/bin/chromium npm run test:e2e` | Passed, four production-bundle checks across desktop and iPhone-sized Chromium viewports |
| Vite proxy against local Laravel | `/sanctum/csrf-cookie` returned 204 and an XSRF cookie. `/api/v1/me` returned the expected unauthenticated 401. |
| Laravel `composer test` using the dedicated PostgreSQL test connection | Passed, 199 tests and 1,228 assertions |

## Next milestone

Approve the visual prototype and complete the design system and app shell. Then connect the real Sanctum sign-in and session flow before enabling private screens. Feature implementation, production hosting, PWA icon assets, service worker registration, and actual iPhone installation verification remain later work.
