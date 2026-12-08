<?php

use Illuminate\Support\Facades\Route;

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
