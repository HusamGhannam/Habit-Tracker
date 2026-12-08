<?php

namespace App\Infrastructure\Development;

use Illuminate\Database\Connectors\ConnectionFactory;
use Illuminate\Database\DatabaseManager;
use Illuminate\Foundation\Application;
use Illuminate\Support\Env;
use RuntimeException;
use UnitEnum;

final class TestDatabaseManager extends DatabaseManager
{
    public const CONNECTION = 'pgsql_test';

    public function __construct(Application $app, ConnectionFactory $factory, private readonly array $approvedConfig)
    {
        parent::__construct($app, $factory);
    }

    public static function enable(Application $app): void
    {
        if (Env::get('LARAVEL_PARALLEL_TESTING')) {
            throw new RuntimeException('Automatic parallel database management is disabled. Run the Laravel suite serially.');
        }

        if (! $app->environment('testing') || $app->configurationIsCached()) {
            throw new RuntimeException('Laravel tests require APP_ENV=testing and uncached configuration.');
        }

        // Application DB_CONNECTION, DB_URL and DB_* never enter the test connection.
        $test = [
            'driver' => 'pgsql',
            'host' => Env::get('HABIT_TEST_DB_HOST', '127.0.0.1'),
            'port' => Env::get('HABIT_TEST_DB_PORT', '5432'),
            'database' => LocalPostgres::TEST_DATABASE,
            'username' => Env::get('HABIT_TEST_DB_USERNAME', 'postgres'),
            'password' => Env::get('HABIT_TEST_DB_PASSWORD', ''),
            'charset' => 'utf8',
            'prefix' => '',
            'search_path' => 'public',
            'timezone' => 'UTC',
        ];

        $app['config']->set([
            'database.default' => self::CONNECTION,
            'database.connections' => [self::CONNECTION => $test],
            'session.connection' => null,
        ]);

        $app->extend('db', static fn ($manager, Application $app) => new self($app, $app['db.factory'], $test));
    }

    protected function makeConnection($name)
    {
        if ($name !== self::CONNECTION
            || $this->app['config']->get('database.connections.'.self::CONNECTION) !== $this->approvedConfig) {
            throw new RuntimeException('Laravel tests require the dedicated PostgreSQL connection without overrides.');
        }

        $connection = $this->factory->make($this->approvedConfig, $name);
        (new LocalPostgres)->verify($connection, LocalPostgres::TEST_DATABASE);

        return $connection;
    }

    public function connectUsing(UnitEnum|string $name, array $config, bool $force = false)
    {
        throw new RuntimeException('Dynamic database connections are disabled in Laravel tests.');
    }
}
