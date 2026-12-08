<?php

use Illuminate\Database\QueryException;
use Illuminate\Support\Facades\Log;
use Illuminate\Support\Facades\Route;
use Monolog\Handler\TestHandler;

test('an unexpected API error omits internal details even with debug enabled', function () {
    config(['app.debug' => true]);
    Route::get('/api/v1/test-failure', fn () => throw new RuntimeException('internal diagnostic details'));

    $this->getJson('/api/v1/test-failure')
        ->assertInternalServerError()
        ->assertExactJson(['error' => ['code' => 'INTERNAL_SERVER_ERROR', 'message' => 'An unexpected error occurred.']]);
});

test('API routing errors use a JSON envelope without dropping the allow header', function () {
    $this->get('/api/v1/unknown')
        ->assertNotFound()
        ->assertJsonPath('error.code', 'RESOURCE_NOT_FOUND');

    $this->get('/api/v1/auth/logout')
        ->assertMethodNotAllowed()
        ->assertHeader('Allow', 'POST')
        ->assertJsonPath('error.code', 'METHOD_NOT_ALLOWED');
});

test('database failures report the SQLSTATE without SQL, bound values, or driver details', function () {
    $handler = new TestHandler;
    Log::driver()->getLogger()->setHandlers([$handler]);
    Route::post('/api/v1/test-database-failure', fn () => throw new QueryException(
        'pgsql_test', 'insert into habit_entries (note) values (?)', ['fixture private note'],
        new PDOException('fixture private driver details', 23514),
    ));

    $this->postJson('/api/v1/test-database-failure')->assertInternalServerError()->assertJsonPath('error.code', 'INTERNAL_SERVER_ERROR');

    [$record] = $handler->getRecords();
    expect($handler->getRecords())->toHaveCount(1)
        ->and($record->message)->toBe('Database query failed.')
        ->and($record->context)->toBe(['connection' => 'pgsql_test', 'sqlstate' => '23514']);
});
