<?php

use Symfony\Component\Process\Process;

test('cached application configuration cannot bypass test database isolation', function () {
    $cache = tempnam(sys_get_temp_dir(), 'habit-config-');

    try {
        file_put_contents($cache, "<?php return ['app' => ['env' => 'local']];");
        $process = new Process([PHP_BINARY, 'artisan', 'db:show'], base_path(), [
            'APP_ENV' => 'testing',
            'APP_CONFIG_CACHE' => $cache,
        ]);
        $process->run();

        expect($process->isSuccessful())->toBeFalse()
            ->and($process->getOutput().$process->getErrorOutput())->toContain('require APP_ENV=testing and uncached configuration');
    } finally {
        unlink($cache);
    }
});

test('the parallel runner cannot manage databases outside the verified test connection', function () {
    $process = new Process([PHP_BINARY, 'artisan', 'route:list'], base_path(), [
        'APP_ENV' => 'testing',
        'LARAVEL_PARALLEL_TESTING' => '1',
    ]);
    $process->run();

    expect($process->isSuccessful())->toBeFalse()
        ->and($process->getOutput().$process->getErrorOutput())->toContain('Automatic parallel database management is disabled');
});

test('the setup command refuses ambiguous or non-development database configuration', function (array $environment, string $message) {
    $process = new Process([PHP_BINARY, 'artisan', 'app:setup-local', '--no-interaction'], base_path(), $environment + [
        'APP_ENV' => 'local',
        'DB_CONNECTION' => 'pgsql',
        'DB_DATABASE' => 'habits_tracker',
        'DB_URL' => '',
    ]);
    $process->run();

    expect($process->isSuccessful())->toBeFalse()
        ->and($process->getOutput())->toContain($message);
})->with([
    'production environment' => [['APP_ENV' => 'production'], 'requires APP_ENV=local'],
    'connection URL' => [['DB_URL' => 'postgresql://fixture@127.0.0.1/habits_tracker'], 'DB_URL unset'],
    'test database' => [['DB_DATABASE' => 'habits_tracker_test'], 'could not verify the habits_tracker'],
]);
