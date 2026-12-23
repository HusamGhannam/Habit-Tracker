# Deploy Small Steps on Railway

Use one web service and one PostgreSQL service in the same Railway project and environment. The root Dockerfile builds the React PWA with Node 24, installs production Composer dependencies and serves the built files and Laravel through Apache and PHP 8.4. No Vite server, separate frontend domain or public database endpoint is needed.

## Configure the web service

1. Select the GitHub branch containing `Dockerfile` and `railway.toml`. Use the repository root. Clear previous custom build, pre-deploy and start commands. The image starts with `bash deploy/start.sh`.
2. Add PostgreSQL (tested with 17). Attach a persistent volume at **/data** on the **web service** for historical timezone rules. Use one web replica. Enable backups for both PostgreSQL and the archive volume.
3. In the web service's Networking settings generate a public domain. Use the injected PORT, or explicitly set PORT and the domain's target port to 8080.
4. Set these **web service variables**. Never commit secrets or copy the local .env file.

| Variable | Value |
| --- | --- |
| APP_KEY | Generate once on a trusted machine with `php artisan key:generate --show` in a configured checkout or `printf 'base64:'; openssl rand -base64 32`. Save the entire value securely and reuse across deploys. |
| DATABASE_URL | Use Railway's reference picker for the database's private connection URL, typically `${{Postgres.DATABASE_URL}}`. Match the actual service name. |
| DB_CONNECTION | Set to `pgsql`. Replace any existing `sqlite` override. |
| APP_URL | Public HTTPS origin without a trailing slash, e.g. `https://my-app.up.railway.app`. Defaults to https plus RAILWAY_PUBLIC_DOMAIN. |

Remove stale DB_URL (takes precedence over DATABASE_URL), SESSION_DOMAIN, SANCTUM_STATEFUL_DOMAINS and local overrides. The image defaults to production, debug off, secure host-only sessions, PostgreSQL, database cache and synchronous queues. Startup derives Sanctum's allowed host from APP_URL. Use that same hostname for all navigation. If using a custom domain, set APP_URL explicitly.

## Recover from an SQLite migration crash

If logs show `Connection: sqlite` with a syntax error near `LOCK`, the web service is using SQLite. The user migration requires PostgreSQL. Verify the deployed commit includes the root Dockerfile and Railway configuration, remove old migration or seeding commands, and check the web service variables above. Redeploy that commit. The Docker startup script validates the driver and URL before migrations. Look for `Archived IANA timezone release` in the logs and then successful migrations or `Nothing to migrate`.

Switching database connections does not copy data. Preserve any existing database with user records before changing services. Do not remove the table lock or reset migrations.

## Deploy and verify

- Deploy the branch. Startup discovers Laravel packages, archives the installed timezone release, runs pending migrations with `--force`, caches configuration and starts Apache and the scheduler. Back up existing data before schema changes. The scheduler prunes expired idempotency records hourly.
- Railway probes `/up` on the injected port. Check deploy logs for successful migration and Apache startup. If the check fails, inspect the first startup error. Verify the key, private database reference, domain, writable volume and port. Never regenerate the key on restart.
- Open the HTTPS domain and refresh `/habits`. Expect the sign-in screen when logged out. Confirm registration, logging a habit, sign-out and sign-in, and check persistence after redeploy. A 419 usually warrants checking the browser origin, session cookie and Sanctum domain.
- Public registration remains enabled. For personal use, restrict access before sharing the URL. Password recovery requires a real mail transport and sender. The default log mailer is deliberately rejected. No email-free recovery option is implemented.
- Roll back to a known compatible image if necessary. Image rollback does not roll back migrations. Keep all referenced timezone releases and restore the database and volume together if needed.

## Local Docker check

Build with `docker build -t habit-live .`. Run against a disposable PostgreSQL instance reachable from Docker, with APP_KEY and DATABASE_URL in a private environment file outside the repository. Stop any preview using 4173 first.

```sh
docker run --env-file /path/to/private.env -e APP_URL=http://localhost:4173 \
    -e PORT=4173 -p 127.0.0.1:4173:4173 -v habit-data:/data habit-live
```

Run the [live Playwright check](LIVE_INTEGRATION.md) from step 3. It creates test records. Do not run it against personal data.

## Local release verification

Railway builds use the base images' certificate stores. The Railway builder rejects secret mounts even when they are optional. If a local proxy requires a custom CA, use a temporary Dockerfile outside the checkout for local verification. The local test used a disposable PostgreSQL 17 container and an injected port of 4199. All 13 migrations applied on first boot. Replacement containers reused the database and timezone archive and reported no outstanding migrations.

The final image passed the live registration, habit creation, logging, logout, login and history journey in desktop Chromium, a 390 × 844 touch viewport and iPhone 13 emulation in Chromium. The measurement selector now shrinks to fit smaller screens. Browser navigation to a protected API endpoint now returns JSON 401 for guests. The health endpoint, SPA routes and service worker returned 200, and Sanctum's CSRF endpoint returned 204. Railway networking, HTTPS termination, backups and email delivery still need verification on the actual service.
