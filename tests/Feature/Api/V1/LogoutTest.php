<?php

use App\Models\User;
use Illuminate\Cookie\CookieValuePrefix;
use Illuminate\Foundation\Testing\DatabaseTransactions;
use Illuminate\Support\Facades\Auth;
use Illuminate\Support\Facades\Crypt;

uses(DatabaseTransactions::class);

test('guests receive the API authentication error for logout', function () {
    config(['sanctum.stateful' => ['localhost']]);

    $this->postJson('/api/v1/auth/logout', [], ['Origin' => 'http://localhost'])
        ->assertUnauthorized()
        ->assertExactJson(['error' => ['code' => 'UNAUTHENTICATED', 'message' => 'Authentication required.']]);
});

test('first-party logout invalidates the session and rotates the CSRF token', function () {
    config(['sanctum.stateful' => ['localhost']]);
    // Exercise framework CSRF validation instead of its PHPUnit bypass.
    $this->app->instance('env', 'local');

    $user = User::factory()->create();
    $previousToken = 'logout-csrf-token';
    $this->withSession([
        Auth::guard('web')->getName() => $user->id,
        '_token' => $previousToken,
        'private-marker' => 'before logout',
    ]);
    $sessionId = session()->getId();
    $header = Crypt::encrypt(CookieValuePrefix::create('XSRF-TOKEN', app('encrypter')->getKey()).$previousToken, false);

    $this->postJson('/api/v1/auth/logout', [], [
        'Origin' => 'http://localhost',
        'X-XSRF-TOKEN' => $header,
    ])->assertNoContent()->assertSessionMissing('private-marker');

    expect(session()->getId())->not->toBe($sessionId)
        ->and(session()->token())->not->toBe($previousToken);
    $this->assertGuest('web');
});

test('a session mutation with a mismatched CSRF token leaves the user signed in', function () {
    config(['sanctum.stateful' => ['localhost']]);
    $this->app->instance('env', 'local');
    $user = User::factory()->create();

    $this->withSession([Auth::guard('web')->getName() => $user->id, '_token' => 'session-csrf-token'])
        ->postJson('/api/v1/auth/logout', [], [
            'Origin' => 'http://localhost',
            'X-CSRF-TOKEN' => 'mismatched',
            'Sec-Fetch-Site' => 'same-origin',
        ])->assertStatus(419)->assertJsonPath('error.code', 'CSRF_TOKEN_MISMATCH');

    $this->assertAuthenticatedAs($user, 'web');
});

test('logout requires the first-party session middleware even when a guard knows the user', function () {
    config(['sanctum.stateful' => ['localhost']]);

    $this->actingAs(User::factory()->create(), 'web')
        ->postJson('/api/v1/auth/logout', [], ['Origin' => 'https://other.example.com'])
        ->assertUnauthorized()
        ->assertJsonPath('error.code', 'UNAUTHENTICATED');

    $this->assertAuthenticated('web');
});
