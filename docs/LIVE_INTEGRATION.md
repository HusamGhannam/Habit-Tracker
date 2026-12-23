# Live integration check

The production React bundle sends same-origin requests through Vite preview to Laravel. Laravel authenticates the browser with Sanctum and stores application data in PostgreSQL. The development server on port 3000 uses fixtures, so use the production build for this check.

## Run locally

Use a disposable local development database with migrations and the timezone archive installed as described in the [README](../README.md). Each browser project registers a unique account under `example.test` and leaves the account, habit and entry in that database. The live test uses the database served by Laravel, independently of PHPUnit's test connection. Never point the proxy at production.

Set Laravel's local `APP_URL=http://localhost:4173`, `SESSION_DOMAIN=localhost` and include `localhost:4173` in `SANCTUM_STATEFUL_DOMAINS`. Keep configuration uncached. Use the same hostname in the browser so cookies match.

Run the following from the repository root in separate Bash terminals. In the prepared cloud workspace, first run `source /workspace/.habit/activate` in each terminal and start PostgreSQL once with `pg_ctl status || pg_ctl -l "$base/postgres.log" start`.

1. Start Laravel. Port 8090 avoids the cloud service on 8000. Disabling server reload retains the local PHP library path.

   ```sh
   php artisan serve --no-reload --host=127.0.0.1 --port=8090
   ```

2. Build and serve the frontend. Rebuild after frontend changes. Reuse an existing preview only if it serves the current build with the same proxy target.

   ```sh
   NODE_ENV=production npm --prefix frontend run build
   DEV_LARAVEL_ORIGIN=http://127.0.0.1:8090 npm --prefix frontend run preview -- --port 4173 --strictPort
   ```

3. Run Playwright. Omit the executable override if using Playwright's installed Chromium.

   ```sh
   PLAYWRIGHT_CHROMIUM_EXECUTABLE=/usr/bin/chromium LIVE_API=1 npm --prefix frontend run test:e2e -- --workers=1
   ```

The live mode uses the running preview and selects only `frontend/tests/live`. The default Playwright command still starts its own preview and runs the foundation suite. Registration is limited to five requests per minute per IP. A 429 on repeated runs requires waiting for the limit to expire.

## Coverage

The browser test registers a user, creates a daily three-page goal, logs three pages and verifies completion after reload. It checks XSRF headers on registration, habit creation and login. It signs out, checks that the account endpoint returns 401, signs back in and verifies both dashboard progress and history. No API responses are intercepted.

During manual verification, registration, habit creation and entry creation returned 201. The dashboard showed 100% after login. History showed one activity, and the analytics overview, comparison, habits, trends, heatmap and behavior requests returned 200. A read-only PostgreSQL join confirmed linked user, habit and entry rows. These checks cover a single happy path. See the [pre-launch checklist](FRONTEND_HANDOVER.md#7-pre-launch-live-integration-checklist) for recovery email, conflict handling, retries and physical-device verification.
