#!/bin/bash
set -eo pipefail
cd /var/www/app
: "${APP_KEY:?Set a permanent Laravel APP_KEY in Railway}"
export DB_URL="${DB_URL:-${DATABASE_URL:-}}"
: "${DB_URL:?Reference the PostgreSQL service DATABASE_URL}"
if [[ "$DB_CONNECTION" != pgsql || ! "$DB_URL" =~ ^(postgres|postgresql|pgsql):// ]]; then
    echo "PostgreSQL required. Set DB_CONNECTION=pgsql and reference the Postgres DATABASE_URL. Remove any stale DB_URL override." >&2
    exit 1
fi
if [[ -z "$APP_URL" ]]; then
    export APP_URL="https://${RAILWAY_PUBLIC_DOMAIN:?Generate a Railway domain or set APP_URL}"
fi
export SANCTUM_STATEFUL_DOMAINS="${SANCTUM_STATEFUL_DOMAINS:-${APP_URL#*://}}"
export HABIT_TZDB_RELEASE=$(awk 'NR==1 {print $3}' /usr/share/zoneinfo/tzdata.zi)
install -d -o www-data -g www-data -m 0750 "$HABIT_TZDB_ARCHIVE"
chown -R www-data:www-data storage bootstrap/cache
artisan() { setpriv --reuid=www-data --regid=www-data --init-groups php artisan "$@"; }
artisan config:clear
artisan package:discover
artisan habits:archive-timezones
artisan migrate --force --no-interaction
artisan config:cache
source /etc/apache2/envvars
apache2 -t
setpriv --reuid=www-data --regid=www-data --init-groups php artisan schedule:work &
scheduler=$!
apache2 -DFOREGROUND &
server=$!
trap 'kill -TERM "$scheduler" "$server" 2>/dev/null || true' EXIT
trap 'exit 0' TERM INT
wait -n "$server" "$scheduler"
exit 1
