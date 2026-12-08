# Small Steps frontend

Small Steps is the React and TypeScript PWA for Habit Tracker. This package uses Vite, Tailwind CSS, shadcn/ui conventions, React Router, TanStack Query, and Axios. Laravel owns data, account sessions, and habit calculations.

## Architecture

| Directory                              | Responsibility                                                                          |
| -------------------------------------- | --------------------------------------------------------------------------------------- |
| `src/app`                              | Application composition, providers, router, and layouts                                 |
| `src/features`                         | Feature-specific pages, hooks, schemas, and API adapters as each feature is implemented |
| `src/components`                       | Shared UI primitives, feedback, navigation, and charts                                  |
| `src/lib`                              | HTTP transport, generated API types, query policy, and shared infrastructure            |
| `src/config`, `src/styles`             | Validated public environment settings and semantic design tokens                        |
| `src/hooks`, `src/types`, `src/assets` | Shared hooks, presentation types, and bundled assets as needed                          |
| `tests`                                | Unit tests, component integration tests, and browser smoke tests                        |
| `public/icons`                         | Reserved for original PWA and Apple touch icon assets                                   |

## Local development

Use Node.js 24.22.3 from `.nvmrc`, or Node.js 22.13 or later on the Node 22 release line. Run frontend npm commands from `frontend/`.

```sh
npm ci --ignore-scripts
cp .env.example .env.local
npm run dev
```

Open `http://127.0.0.1:3000` for the scaffold. To connect the development proxy, run `php artisan serve --host=127.0.0.1 --port=8000` from the repository root using the existing local Laravel setup. The frontend routes `/api` and `/sanctum` through Vite. The browser sees the API at the frontend origin.

- `DEV_LARAVEL_ORIGIN` sets the server-side proxy destination. Its default is `http://127.0.0.1:8000`.
- `VITE_API_BASE_URL` uses the same-origin `/api/v1` contract. `VITE_API_TIMEOUT_MS` sets the standard request timeout and defaults to 15000 ms. Treat all `VITE_*` values as public.
- In local Laravel settings, include `127.0.0.1:3000` in `SANCTUM_STATEFUL_DOMAINS`. Use a host-only session cookie, and use `SESSION_SECURE_COOKIE=false` for local HTTP. Set the local `APP_URL` to the frontend origin when testing password-reset links. Production is intended to use HTTPS with the API and frontend under one origin.
- The future sign-in flow starts by fetching `/sanctum/csrf-cookie`. The shared Axios configuration sends the browser session and the `X-XSRF-TOKEN` header on API calls. Application feature adapters will use this client during integration.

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

`npm run format` formats source files. `npm run api:generate` regenerates TypeScript types from `docs/openapi.yaml`. Commit the generated file when the contract changes. To test with an installed compatible Chromium instead, set `PLAYWRIGHT_CHROMIUM_EXECUTABLE` to its executable path.

`npm run build` writes the static bundle to `dist/`. `npm run preview` serves that bundle locally. The current scope is application composition, placeholder routes, styling tokens, API preparation, tests, and the PWA manifest. Live authentication, feature screens, icon assets, service worker registration, and device installation verification are later milestones.
