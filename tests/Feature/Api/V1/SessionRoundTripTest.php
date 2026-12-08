<?php

use App\Models\User;
use App\Models\UserTimezoneHistory;
use Illuminate\Foundation\Testing\DatabaseTransactions;
use Illuminate\Support\Facades\Auth;

uses(DatabaseTransactions::class);

test('the first-party client can initialize CSRF, authenticate by cookie, and log out', function () {
    config([
        'sanctum.stateful' => ['localhost'],
        'session.driver' => 'database',
        'session.domain' => null,
    ]);
    $this->app->instance('env', 'local');
    $user = User::factory()->create(['email' => 'round-trip@example.com']);
    UserTimezoneHistory::factory()->for($user)->create();
    $sessionCookie = config('session.cookie');
    $headers = ['Origin' => 'http://localhost', 'Sec-Fetch-Site' => 'same-origin'];

    $csrf = $this->get('/sanctum/csrf-cookie')->assertNoContent();

    $this->withCredentials()->withUnencryptedCookie($sessionCookie, $csrf->getCookie($sessionCookie, false)->getValue());
    $login = $this->postJson('/api/v1/auth/login', ['email' => $user->email, 'password' => 'password'], [
        ...$headers, 'X-XSRF-TOKEN' => $csrf->getCookie('XSRF-TOKEN', false)->getValue(),
    ])->assertOk()->assertJsonPath('data.id', $user->id);

    Auth::forgetGuards();
    $this->app->forgetInstance('session.store');
    $this->app['session']->forgetDrivers();
    $this->withUnencryptedCookie($sessionCookie, $login->getCookie($sessionCookie, false)->getValue());

    $this->getJson('/api/v1/me', $headers)->assertOk()->assertJsonPath('data.id', $user->id);
    $this->postJson('/api/v1/auth/logout', [], $headers)->assertStatus(419);
    $this->postJson('/api/v1/auth/logout', [], [
        ...$headers, 'X-XSRF-TOKEN' => $login->getCookie('XSRF-TOKEN', false)->getValue(),
    ])->assertNoContent();

    Auth::forgetGuards();
    $this->app->forgetInstance('session.store');
    $this->app['session']->forgetDrivers();
    $this->getJson('/api/v1/me', $headers)->assertUnauthorized();
});

test('a password change keeps the rotated session and invalidates a second browser session', function () {
    config([
        'sanctum.stateful' => ['localhost'],
        'session.driver' => 'database',
        'session.domain' => null,
        'session.secure' => true,
    ]);
    $this->app->instance('env', 'local');
    $user = User::factory()->create();
    UserTimezoneHistory::factory()->for($user)->create();
    $sessionCookie = config('session.cookie');
    $headers = ['Origin' => 'https://localhost', 'Sec-Fetch-Site' => 'same-origin'];
    $resetClient = function (): void {
        Auth::forgetGuards();
        $this->app->forgetInstance('session.store');
        $this->app['session']->forgetDrivers();
    };
    $login = function () use ($resetClient, $user, $sessionCookie, $headers) {
        $resetClient();
        $this->withCredentials()->withUnencryptedCookie($sessionCookie, '');
        $csrf = $this->get('/sanctum/csrf-cookie')->assertNoContent();

        $this->withUnencryptedCookie($sessionCookie, $csrf->getCookie($sessionCookie, false)->getValue());

        return $this->postJson('/api/v1/auth/login', ['email' => $user->email, 'password' => 'password'], [
            ...$headers, 'X-XSRF-TOKEN' => $csrf->getCookie('XSRF-TOKEN', false)->getValue(),
        ])->assertOk();
    };

    $stale = $login()->getCookie($sessionCookie, false);
    $active = $login();
    $cookie = $active->getCookie($sessionCookie, false);
    expect($cookie->getValue())->not->toBe($stale->getValue())
        ->and($cookie->isSecure())->toBeTrue()
        ->and($cookie->isHttpOnly())->toBeTrue()
        ->and($cookie->getSameSite())->toBe('lax');

    $resetClient();
    $this->withUnencryptedCookie($sessionCookie, $cookie->getValue());
    $changed = $this->putJson('/api/v1/me/password', [
        'version' => 1, 'current_password' => 'password', 'password' => 'new fixture password',
        'password_confirmation' => 'new fixture password',
    ], [...$headers, 'X-XSRF-TOKEN' => $active->getCookie('XSRF-TOKEN', false)->getValue()])->assertOk();

    $resetClient();
    $this->withUnencryptedCookie($sessionCookie, $stale->getValue());
    $this->getJson('/api/v1/me', $headers)->assertUnauthorized();

    $resetClient();
    $this->withUnencryptedCookie($sessionCookie, $changed->getCookie($sessionCookie, false)->getValue());
    $this->getJson('/api/v1/me', $headers)->assertOk()->assertJsonPath('data.version', 2);
});
