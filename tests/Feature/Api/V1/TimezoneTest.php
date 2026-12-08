<?php

use App\Models\Habit;
use App\Models\HabitTarget;
use App\Models\User;
use App\Models\UserTimezoneHistory;
use Carbon\CarbonImmutable;
use Illuminate\Foundation\Testing\DatabaseTransactions;
use Tests\Support\UsesTimezoneArchive;

uses(DatabaseTransactions::class, UsesTimezoneArchive::class);

beforeEach(function () {
    config(['sanctum.stateful' => ['localhost']]);
    $this->withHeaders(['Origin' => 'http://localhost']);
    $this->travelTo(CarbonImmutable::parse('2026-06-10T12:00:00Z'));
});

test('a scheduled timezone is versioned, activates at the boundary, and remains owner scoped', function () {
    $user = User::factory()->create();
    $other = User::factory()->create();
    UserTimezoneHistory::factory()->for($user)->create(['effective_from' => '2026-01-01T00:00:00Z']);
    UserTimezoneHistory::factory()->for($other)->create(['timezone' => 'Asia/Tokyo', 'effective_from' => '2026-01-01T00:00:00Z']);
    $this->actingAs($user, 'web');

    $this->putJson('/api/v1/me/timezone', ['timezone' => 'America/New_York'])->assertStatus(428);
    $this->putJson('/api/v1/me/timezone', ['timezone' => 'Invalid/Place', 'version' => 1])->assertUnprocessable();
    $this->putJson('/api/v1/me/timezone', ['timezone' => 'America/New_York', 'version' => 1])
        ->assertOk()->assertJsonPath('data.current.timezone', 'UTC')
        ->assertJsonPath('data.pending.effective_from', '2026-06-11T00:00:00.000000Z')->assertJsonPath('data.version', 2);
    $this->putJson('/api/v1/me/timezone', ['timezone' => 'America/New_York', 'version' => 2])
        ->assertOk()->assertJsonPath('data.version', 2);
    $this->putJson('/api/v1/me/timezone', ['timezone' => 'Asia/Tokyo', 'version' => 1])->assertConflict();
    $this->getJson('/api/v1/me')->assertOk()->assertJsonPath('data.timezone', 'UTC');
    $this->travelTo(CarbonImmutable::parse('2026-06-11T00:00:00Z'));
    $this->getJson('/api/v1/me')->assertOk()->assertJsonPath('data.timezone', 'America/New_York');
    $this->getJson('/api/v1/me/timezone-history')->assertOk()->assertJsonCount(2, 'data')
        ->assertJsonPath('data.0.timezone', 'UTC')->assertJsonPath('data.1.timezone', 'America/New_York');
});

test('replacing a scheduled timezone recalculates pending boundaries without moving a simultaneous target', function () {
    $user = User::factory()->create();
    UserTimezoneHistory::factory()->for($user)->create(['effective_from' => '2026-01-01T00:00:00Z']);
    $weekly = Habit::factory()->for($user)->create();
    $daily = Habit::factory()->for($user)->create();

    $currentWeekly = HabitTarget::factory()->for($weekly)->create([
        'period' => 'weekly', 'effective_from' => '2026-06-08T00:00:00Z', 'effective_until' => '2026-06-15T00:00:00Z',
    ]);
    $pendingWeekly = HabitTarget::factory()->for($weekly)->create([
        'period' => 'weekly', 'effective_from' => '2026-06-15T00:00:00Z',
    ]);
    HabitTarget::factory()->for($daily)->create([
        'period' => 'daily', 'effective_from' => '2026-06-10T00:00:00Z', 'effective_until' => '2026-06-11T00:00:00Z',
    ]);
    $simultaneous = HabitTarget::factory()->for($daily)->create([
        'period' => 'daily', 'effective_from' => '2026-06-11T00:00:00Z',
    ]);
    $this->actingAs($user, 'web');

    $this->putJson('/api/v1/me/timezone', ['timezone' => 'America/New_York', 'version' => 1])->assertOk();
    expect($pendingWeekly->refresh()->effective_from->toIso8601String())->toBe('2026-06-15T04:00:00+00:00');

    $this->putJson('/api/v1/me/timezone', ['timezone' => 'Asia/Tokyo', 'version' => 2])->assertOk();
    expect($pendingWeekly->refresh()->effective_from->toIso8601String())->toBe('2026-06-14T15:00:00+00:00')
        ->and($currentWeekly->refresh()->effective_until->equalTo($pendingWeekly->effective_from))->toBeTrue()
        ->and($currentWeekly->effective_from->toIso8601String())->toBe('2026-06-08T00:00:00+00:00')
        ->and($simultaneous->refresh()->effective_from->toIso8601String())->toBe('2026-06-11T00:00:00+00:00')
        ->and($user->timezoneHistory()->count())->toBe(2);
});
