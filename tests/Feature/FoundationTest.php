<?php

use App\Models\User;
use Illuminate\Foundation\Testing\DatabaseTransactions;
use Illuminate\Support\Facades\Auth;
use Illuminate\Support\Facades\Route;

uses(DatabaseTransactions::class);

test('the starter page and health endpoint boot', function () {
    $this->get('/')->assertOk()->assertSee(config('app.name'));
    $this->get('/up')->assertOk();
});

test('Sanctum initializes both csrf and session cookies', function () {
    $this->get('/sanctum/csrf-cookie')
        ->assertNoContent()
        ->assertCookie('XSRF-TOKEN', encrypted: false)
        ->assertCookie(config('session.cookie'));
});

test('Sanctum resolves a user from the first-party web session', function () {
    config(['sanctum.stateful' => ['localhost']]);

    Route::post('/api/foundation/session', fn () => ['id' => Auth::id()])
        ->middleware(['api', 'auth:sanctum']);

    $headers = ['Origin' => 'http://localhost'];
    $this->postJson('/api/foundation/session', [], $headers)->assertUnauthorized();

    $user = User::factory()->create();
    $this->withSession([Auth::guard('web')->getName() => $user->getKey()])
        ->postJson('/api/foundation/session', [], $headers)
        ->assertOk()
        ->assertExactJson(['id' => $user->getKey()]);
});

test('the development setup command rejects other application environments', function () {
    $this->artisan('app:setup-local')
        ->expectsOutput('Local setup requires APP_ENV=local, uncached configuration, and DB_CONNECTION=pgsql.')
        ->assertFailed();
});
