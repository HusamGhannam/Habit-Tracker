<?php

use App\Models\User;
use Illuminate\Foundation\Testing\DatabaseTransactions;
use Illuminate\Support\Facades\Hash;

uses(DatabaseTransactions::class);

test('personal recovery codes are bound to the owner and can only be used once', function () {
    $owner = User::factory()->create();
    $code = bin2hex(random_bytes(32));
    config([
        'sanctum.stateful' => ['localhost'],
        'personal.enabled' => true,
        'personal.owner_email' => $owner->email,
        'personal.recovery_digests' => hash('sha256', $code),
    ]);

    $payload = [
        'email' => $owner->email,
        'token' => $code,
        'password' => 'new owner password',
        'password_confirmation' => 'new owner password',
    ];

    $this->withHeader('Origin', 'http://localhost');
    $this->postJson('/api/v1/auth/register', [
        'email' => 'guest@example.test', 'name' => 'Guest', 'timezone' => 'UTC',
        'password' => $payload['password'], 'password_confirmation' => $payload['password'],
    ])->assertForbidden();
    $this->postJson('/api/v1/auth/forgot-password', ['email' => $owner->email])->assertServiceUnavailable();
    $this->postJson('/api/v1/auth/reset-password', [...$payload, 'email' => 'other@example.test'])
        ->assertUnprocessable();
    $this->postJson('/api/v1/auth/reset-password', $payload)->assertOk();
    expect(Hash::check($payload['password'], $owner->fresh()->password))->toBeTrue();
    $this->travel(1)->minutes();
    $this->postJson('/api/v1/auth/reset-password', $payload)->assertUnprocessable();
});
