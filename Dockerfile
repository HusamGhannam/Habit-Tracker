FROM node:24-trixie-slim AS frontend
WORKDIR /ui
COPY frontend/package*.json ./
RUN --mount=type=secret,id=local_ca,target=/etc/ssl/certs/ca-certificates.crt NODE_EXTRA_CA_CERTS=/etc/ssl/certs/ca-certificates.crt npm ci --ignore-scripts --no-audit
COPY frontend/ ./
RUN NODE_ENV=production npm run build

FROM debian:trixie-slim AS php
RUN apt-get update && DEBIAN_FRONTEND=noninteractive apt-get install -y --no-install-recommends \
    apache2 libapache2-mod-php8.4 php8.4-cli php8.4-pgsql php8.4-mbstring \
    php8.4-xml php8.4-curl php8.4-intl php8.4-bcmath php8.4-zip \
    ca-certificates tzdata util-linux && rm -rf /var/lib/apt/lists/*

FROM php AS backend
COPY --from=composer:2 /usr/bin/composer /usr/local/bin/composer
WORKDIR /var/www/app
COPY composer.json composer.lock ./
RUN --mount=type=secret,id=local_ca,target=/etc/ssl/certs/ca-certificates.crt composer install --no-dev --no-scripts --no-autoloader --prefer-dist --no-interaction
COPY . .
RUN rm -rf frontend && mkdir -p bootstrap/cache storage/app/private storage/framework/cache/data \
    storage/framework/sessions storage/framework/views storage/logs \
    && composer dump-autoload --no-dev --optimize --no-scripts \
    && composer check-platform-reqs --no-dev && chmod -R a+rX .

FROM php
WORKDIR /var/www/app
COPY --from=backend /var/www/app/ ./
COPY --from=frontend /ui/dist/ public/
RUN chmod -R a+rX public && a2enmod rewrite headers && \
    ln -sf /proc/self/fd/2 /var/log/apache2/error.log && \
    cp deploy/apache.conf /etc/apache2/sites-available/000-default.conf && \
    echo 'Listen ${PORT}' > /etc/apache2/ports.conf && \
    echo 'ServerName localhost' >> /etc/apache2/apache2.conf
ENV APP_ENV=production APP_DEBUG=false DB_CONNECTION=pgsql PORT=8080 \
    SESSION_DRIVER=database SESSION_SECURE_COOKIE=true CACHE_STORE=database \
    QUEUE_CONNECTION=sync LOG_CHANNEL=stderr HABIT_TZDB_ARCHIVE=/data/tzdb
EXPOSE 8080
CMD ["bash", "deploy/start.sh"]
