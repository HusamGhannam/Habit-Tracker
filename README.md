# Habit Tracker — Engineering baseline V1.0

Approved design, 7 December 2026. See [implementation status](docs/IMPLEMENTATION_STATUS.md) for milestones and verification results.

## Start here
| Document | Purpose |
|---|---|
| [01 Product vision](docs/01-product-vision.md) | Scope and domain model |
| [02 Requirements](docs/02-functional-requirements.md) | Functional and non-functional requirements V1.1 |
| [03 Use cases](docs/03-use-cases.md) | 25 workflows |
| [04 Business rules](docs/04-business-rules.md) | Domain invariants and edge cases |
| [05 Database](docs/05-database-design.md) | Seven-table PostgreSQL schema |
| [06 API](docs/06-api-specification.md) | HTTP conventions and endpoint registry |
| [OpenAPI](docs/openapi.yaml) | Machine-readable 37-operation contract |
| [07 Architecture](docs/07-architecture.md) | Laravel layers and dependencies |
| [08 Implementation](docs/08-implementation-plan.md) | Incremental milestones |
| [09 Testing](docs/09-testing-strategy.md) | Acceptance and verification |
| [Decision register](docs/decisions/0001-open-decisions.md) | Unresolved details and proposed resolutions |
| [AGENTS.md](AGENTS.md) | Mandatory coding-agent instructions |

## Deployment

For a personal deployment, see the [Render and Neon setup](docs/RENDER.md).

See the [Railway deployment guide](docs/RAILWAY.md) for the Docker build, PostgreSQL reference, persistent storage and release checks.

## Development
Use PHP 8.4 with PDO PostgreSQL, Composer, and local PostgreSQL 17. For scaffold assets, use Node 22.12+ on the Node 22 line or Node 24.

1. Provision two local databases named `habits_tracker` and `habits_tracker_test`. Use a separate test login limited to the test database where possible.
2. Copy `.env.example` to `.env` and set the local PostgreSQL host or Unix socket directory, port, and credentials. Use `APP_ENV=local`, `DB_CONNECTION=pgsql`, and `DB_DATABASE=habits_tracker`. Leave `DB_URL` unset for local setup.
3. Run `composer setup`. It verifies the configured local database and the connected database and login before migrating. An existing application key is preserved.
4. Set `HABIT_TEST_DB_HOST`, `HABIT_TEST_DB_PORT`, `HABIT_TEST_DB_USERNAME`, and `HABIT_TEST_DB_PASSWORD` for the local test database as needed. Use process settings or an ignored `.env.testing` file. Run `APP_ENV=testing php artisan migrate`, then `composer test`. The test connection is fixed to `habits_tracker_test` and verifies the connected database and role. Use uncached configuration and run the Laravel suite serially.
5. For frontend assets, run `npm ci --ignore-scripts` followed by `npm run build`.

### Small Steps frontend

The React PWA and Laravel scaffold have independent npm lockfiles. From the repository root, run `npm --prefix frontend ci --ignore-scripts`, then `npm run frontend:dev` for the fixture-backed app on port 3000 or `npm run frontend:build` for the production bundle. The root `npm run build` still builds Laravel assets.

See the [live integration check](docs/LIVE_INTEGRATION.md) for a repeatable Playwright test against Laravel and PostgreSQL, including cloud port settings.

For local API integration, run Laravel on port 8000 and use `npm --prefix frontend run preview -- --port 4173` after building the PWA. Open the preview with the hostname `localhost` to match the example session cookie domain. Set Laravel's `APP_URL` to the preview origin for recovery links. See the [frontend guide](frontend/README.md) for checks and proxy settings.

### Account API prerequisites

- Install the distro timezone database and its `zic` and `zdump` utilities. Run `php artisan habits:archive-timezones` to compile the installed `tzdata.zi` into `storage/app/private/tzdb/<release>`. Set `HABIT_TZDB_RELEASE` to the release printed by the command. `HABIT_TZDB_ARCHIVE` can set an absolute archive path. Retain every referenced release in shared, backed-up storage across deploys. Selecting a newer release leaves existing history pinned.
- The API uses first-party Sanctum sessions. Fetch `GET /sanctum/csrf-cookie`, send cookie credentials from a configured stateful origin, and send the returned `X-XSRF-TOKEN` on API mutations. Use HTTPS and secure cookies in deployment.
- Configure a mail delivery transport and the same-site `APP_URL` to deliver reset links. Local tests use the in-memory mailer. The API rejects the log transport because reset links contain credentials. The link opens `/reset-password`, which is reserved for the later PWA. The backend reset endpoint is `POST /api/v1/auth/reset-password`.

See the status file for implemented behavior.

## Authority
Approved product and business semantics take precedence over illustrative examples. API and database specifications must agree. New engineering defaults are labeled in the decision register; do not silently treat unresolved items as approved. No fabricated original rule IDs: the initial BR-01–20 wording was not recoverable in full; their known semantics are consolidated under local CORE identifiers. BR-21–29 numbering is retained. The API schema is a design baseline, not a verified server contract.
