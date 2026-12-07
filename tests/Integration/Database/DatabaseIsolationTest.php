<?php

use App\Infrastructure\Development\LocalPostgres;
use App\Infrastructure\Development\TestDatabaseManager;
use Illuminate\Database\PostgresConnection;
use Illuminate\Support\Facades\DB;

test('the test connection resolves to the dedicated local PostgreSQL database', function () {
    $connection = DB::connection();

    expect($connection->getName())->toBe(TestDatabaseManager::CONNECTION)
        ->and($connection->getDriverName())->toBe('pgsql')
        ->and($connection->scalar('select current_database()'))->toBe('habits_tracker_test')
        ->and($connection->getConfig('url'))->toBeNull();
});

test('a development connection cannot be selected in the test application', function () {
    config(['database.connections.pgsql' => config('database.connections.pgsql_test')]);
    DB::setDefaultConnection('pgsql');

    expect(fn () => DB::connection())->toThrow(RuntimeException::class, 'dedicated PostgreSQL connection');
});

test('overriding the dedicated connection is rejected before use', function (string $key, mixed $value) {
    config(["database.connections.pgsql_test.{$key}" => $value]);

    expect(fn () => DB::connection())->toThrow(RuntimeException::class, 'without overrides');
})->with([
    'development database' => ['database', 'habits_tracker'],
    'connection URL' => ['url', 'postgresql://localhost/habits_tracker'],
    'alternate driver' => ['driver', 'sqlite'],
    'write configuration' => ['write', ['database' => 'habits_tracker']],
]);

test('reconnection validates the destination again', function () {
    DB::connection();
    config(['database.connections.pgsql_test.database' => 'habits_tracker']);

    expect(fn () => DB::reconnect())->toThrow(RuntimeException::class, 'without overrides');
});

test('dynamic connections cannot bypass the test guard', function () {
    expect(fn () => DB::build(['driver' => 'pgsql', 'database' => 'habits_tracker']))
        ->toThrow(RuntimeException::class, 'Dynamic database connections are disabled');
});

test('an actual connection to the wrong database is rejected even if its reported config matches', function () {
    $connection = DB::connection();
    $guard = $this->app->make(LocalPostgres::class);
    $reportedConfig = $connection->getConfig();
    $reportedConfig['database'] = 'habits_tracker';

    $misreportedConnection = new PostgresConnection(
        $connection->getPdo(),
        'habits_tracker',
        '',
        $reportedConfig,
    );

    expect(fn () => $guard->verify($misreportedConnection, 'habits_tracker'))
        ->toThrow(RuntimeException::class, 'does not match');
});
