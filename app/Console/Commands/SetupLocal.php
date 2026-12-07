<?php

namespace App\Console\Commands;

use App\Infrastructure\Development\InitializeApplicationKey;
use App\Infrastructure\Development\LocalPostgres;
use Illuminate\Console\Command;
use Illuminate\Database\DatabaseManager;
use Illuminate\Foundation\Application;
use Throwable;

final class SetupLocal extends Command
{
    protected $signature = 'app:setup-local';

    protected $description = 'Initialize the Laravel key and migrate the verified local development database';

    public function handle(Application $app, DatabaseManager $database, LocalPostgres $guard, InitializeApplicationKey $key): int
    {
        if (! $app->environment('local') || $app->configurationIsCached() || $database->getDefaultConnection() !== 'pgsql') {
            $this->error('Local setup requires APP_ENV=local, uncached configuration, and DB_CONNECTION=pgsql.');

            return self::FAILURE;
        }

        // Check the raw URL before Laravel resolves it and drops it from the connection config.
        if (filled($app['config']->get('database.connections.pgsql.url'))) {
            $this->error('Local setup requires individual PostgreSQL settings with DB_URL unset.');

            return self::FAILURE;
        }

        try {
            $guard->verify($database->connection('pgsql'), LocalPostgres::DEVELOPMENT_DATABASE);
        } catch (Throwable) {
            $this->error('Local setup could not verify the habits_tracker PostgreSQL database and login role.');

            return self::FAILURE;
        }

        try {
            $key->run();
        } catch (Throwable) {
            $this->error('Local setup could not initialize the application key. Check the local APP_KEY and environment file.');

            return self::FAILURE;
        }

        return $this->call('migrate', ['--database' => 'pgsql', '--no-interaction' => true]);
    }
}
