<?php

use App\Models\User;
use App\Models\UserTimezoneHistory;
use Illuminate\Foundation\Testing\DatabaseTransactions;
use Illuminate\Support\Facades\Hash;
use Tests\Support\UsesTimezoneArchive;

uses(DatabaseTransactions::class, UsesTimezoneArchive::class);

beforeEach(function () {
    config(['sanctum.stateful' => ['localhost']]);
    $this->withHeaders(['Origin' => 'http://localhost']);
});

test('registration commits owned timezone history before authenticating the new user', function () {
    $request = [
        'name' => 'New user',
        'email' => ' New@Example.com ',
        'password' => 'strong password 123',
        'password_confirmation' => 'strong password 123',
        'timezone' => 'America/New_York',
    ];

    $response = $this->postJson('/api/v1/auth/register', $request)->assertCreated();
    $user = User::query()->findOrFail($response->json('data.id'));
    $response->assertExactJson(['data' => [
        'id' => $user->id, 'name' => 'New user', 'email' => 'new@example.com', 'timezone' => 'America/New_York', 'version' => 1,
    ]]);
    expect(Hash::check($request['password'], $user->password))->toBeTrue();
    expect($user->timezoneHistory()->sole()->tzdb_release)->toBe(config('habits.tzdb_release'));
    $this->assertAuthenticatedAs($user, 'web');
});

test('registration rejects unknown fields, invalid timezones and duplicate normalized email', function () {
    $payload = [
        'name' => 'New user', 'email' => 'new@example.com', 'password' => 'strong password 123',
        'password_confirmation' => 'strong password 123', 'timezone' => 'UTC',
    ];

    $this->postJson('/api/v1/auth/register', [...$payload, 'version' => 42])
        ->assertUnprocessable()->assertJsonPath('error.code', 'VALIDATION_FAILED')->assertJsonStructure(['error' => ['fields' => ['version']]]);
    $this->postJson('/api/v1/auth/register', [...$payload, 'timezone' => '../UTC'])
        ->assertUnprocessable()->assertJsonStructure(['error' => ['fields' => ['timezone']]]);
    $this->assertDatabaseMissing('users', ['email' => $payload['email']]);
    User::factory()->create(['email' => $payload['email']]);
    $this->postJson('/api/v1/auth/register', [...$payload, 'email' => 'NEW@example.com'])
        ->assertUnprocessable()->assertJsonStructure(['error' => ['fields' => ['email']]]);
    $this->assertGuest('web');
});

test('registration rolls back an account when its timezone cannot be written', function () {
    UserTimezoneHistory::creating(fn () => throw new RuntimeException('fixture timezone write failure'));

    $this->postJson('/api/v1/auth/register', [
        'name' => 'New user', 'email' => 'rollback@example.com', 'password' => 'strong password 123',
        'password_confirmation' => 'strong password 123', 'timezone' => 'UTC',
    ])->assertInternalServerError();

    $this->assertDatabaseMissing('users', ['email' => 'rollback@example.com']);
    $this->assertGuest('web');
});

test('login normalizes email, rotates the session and rejects invalid credentials generically', function () {
    $user = User::factory()->create(['email' => 'known@example.com']);
    UserTimezoneHistory::factory()->for($user)->create();
    $this->withSession(['_token' => 'before']);
    $priorId = session()->getId();

    $this->postJson('/api/v1/auth/login', ['email' => $user->email, 'password' => 'wrong'])
        ->assertUnauthorized()->assertJsonPath('error.code', 'UNAUTHENTICATED');
    $this->postJson('/api/v1/auth/login', ['email' => ' KNOWN@EXAMPLE.COM ', 'password' => 'password'])
        ->assertOk()->assertJsonPath('data.id', $user->id)->assertJsonMissingPath('data.password');

    $this->assertAuthenticatedAs($user, 'web');
    expect(session()->getId())->not->toBe($priorId)->and(session()->token())->not->toBe('before');
});

test('login enforces the account and IP attempt limit', function () {
    for ($attempt = 0; $attempt < 5; $attempt++) {
        $this->postJson('/api/v1/auth/login', ['email' => 'rate@example.com', 'password' => 'wrong'])->assertUnauthorized();
    }

    $this->postJson('/api/v1/auth/login', ['email' => 'RATE@example.com', 'password' => 'wrong'])
        ->assertTooManyRequests()->assertJsonPath('error.code', 'RATE_LIMIT_EXCEEDED');
});

test('profile belongs to the session identity and increments a matching version only on change', function () {
    $user = User::factory()->create();
    $other = User::factory()->create();
    UserTimezoneHistory::factory()->for($user)->create();
    $this->getJson('/api/v1/me')->assertUnauthorized();
    $this->actingAs($user, 'web');

    $this->getJson('/api/v1/me')->assertOk()->assertJsonPath('data.id', $user->id)->assertJsonPath('data.version', 1);
    $this->patchJson('/api/v1/me', ['name' => 'No version'])->assertStatus(428)->assertJsonPath('error.code', 'VERSION_REQUIRED');
    $this->patchJson('/api/v1/me', ['name' => 'New name', 'version' => 1, 'user_id' => $other->id])->assertUnprocessable();
    $this->patchJson('/api/v1/me', ['email' => $other->email, 'version' => 1])->assertUnprocessable();
    $this->patchJson('/api/v1/me', ['name' => 'New name', 'version' => 1])->assertOk()->assertJsonPath('data.version', 2);
    $this->patchJson('/api/v1/me', ['name' => 'New name', 'version' => 2])->assertOk()->assertJsonPath('data.version', 2);
    $this->patchJson('/api/v1/me', ['name' => 'Stale', 'version' => 1])->assertConflict()->assertJsonPath('error.code', 'VERSION_CONFLICT');
    expect($user->refresh()->name)->toBe('New name');
});

test('browser navigation to the account API returns a JSON guest error', function () {
    $this->get('/api/v1/me', ['Accept' => 'text/html'])
        ->assertUnauthorized()
        ->assertJsonPath('error.code', 'UNAUTHENTICATED');
});
