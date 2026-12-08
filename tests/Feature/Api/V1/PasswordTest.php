<?php

use App\Models\User;
use Illuminate\Auth\Notifications\ResetPassword;
use Illuminate\Foundation\Testing\DatabaseTransactions;
use Illuminate\Support\Facades\Hash;
use Illuminate\Support\Facades\Notification;
use Illuminate\Support\Facades\Password;

uses(DatabaseTransactions::class);

beforeEach(function () {
    config(['sanctum.stateful' => ['localhost'], 'mail.default' => 'array']);
    $this->withHeaders(['Origin' => 'http://localhost']);
});

test('recovery sends one notification and acknowledges known and unknown emails equally', function () {
    Notification::fake();
    $user = User::factory()->create();

    $known = $this->postJson('/api/v1/auth/forgot-password', ['email' => $user->email])->assertOk();
    $this->postJson('/api/v1/auth/forgot-password', ['email' => 'unknown@example.com'])->assertOk()->assertExactJson($known->json());
    Notification::assertSentTo($user, ResetPassword::class);
    Notification::assertCount(1);
});

test('a successful reset consumes the token and invalid or expired tokens cannot change passwords', function () {
    $user = User::factory()->create();
    $expired = Password::createToken($user);
    $this->travel(61)->minutes();
    $payload = [
        'email' => $user->email, 'token' => $expired,
        'password' => 'strong password 456', 'password_confirmation' => 'strong password 456',
    ];

    $this->postJson('/api/v1/auth/reset-password', $payload)->assertUnprocessable();
    expect(Hash::check('password', $user->refresh()->password))->toBeTrue();

    $payload['token'] = Password::createToken($user);
    $this->postJson('/api/v1/auth/reset-password', $payload)->assertOk();
    $this->postJson('/api/v1/auth/reset-password', $payload)->assertUnprocessable();
    expect(Hash::check($payload['password'], $user->refresh()->password))->toBeTrue()
        ->and($user->version)->toBe(2);
});

test('a current password change requires matching version and invalidates recovery credentials', function () {
    $user = User::factory()->create();
    $token = Password::createToken($user);
    $this->actingAs($user, 'web');
    $payload = [
        'current_password' => 'password', 'password' => 'strong password 456',
        'password_confirmation' => 'strong password 456', 'version' => 1,
    ];

    $this->putJson('/api/v1/me/password', [...$payload, 'version' => 2])->assertConflict();
    $this->putJson('/api/v1/me/password', [...$payload, 'current_password' => 'wrong'])->assertUnprocessable();
    $this->putJson('/api/v1/me/password', $payload)->assertOk();

    expect(Hash::check($payload['password'], $user->refresh()->password))->toBeTrue()
        ->and($user->version)->toBe(2)
        ->and(Password::tokenExists($user, $token))->toBeFalse();
    $this->assertAuthenticatedAs($user, 'web');
});

test('password recovery refuses mailers that can write reset credentials to logs', function (string $mailer) {
    config([
        'mail.default' => $mailer,
        'mail.mailers.failover.mailers' => ['smtp', 'roundrobin'],
        'mail.mailers.roundrobin.mailers' => ['array', 'log'],
        'mail.mailers.url-configured' => ['transport' => 'smtp', 'url' => 'log://localhost'],
    ]);
    Notification::fake();
    $user = User::factory()->create();

    $this->postJson('/api/v1/auth/forgot-password', ['email' => $user->email])->assertServiceUnavailable();
    $this->assertDatabaseMissing('password_reset_tokens', ['email' => $user->email]);
    Notification::assertNothingSent();
})->with(['log', 'failover', 'url-configured']);
