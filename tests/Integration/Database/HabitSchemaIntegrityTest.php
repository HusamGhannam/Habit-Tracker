<?php

use App\Models\Habit;
use App\Models\HabitEntry;
use App\Models\HabitStatusHistory;
use App\Models\HabitTarget;
use App\Models\IdempotencyKey;
use App\Models\User;
use App\Models\UserTimezoneHistory;
use Illuminate\Database\QueryException;
use Illuminate\Foundation\Testing\DatabaseTransactions;
use Illuminate\Support\Facades\DB;

uses(DatabaseTransactions::class);

test('the application models load their ownership relationships and exact quantities', function () {
    $user = User::factory()->create();
    $habit = Habit::factory()->for($user)->create()->refresh();
    $target = HabitTarget::factory()->for($habit)->create();
    $entry = HabitEntry::factory()->for($habit)->create();
    $status = HabitStatusHistory::factory()->for($habit)->create();
    $timezone = UserTimezoneHistory::factory()->for($user)->create();
    $key = IdempotencyKey::factory()->for($user)->create();

    expect($user->habits->sole()->is($habit))->toBeTrue()
        ->and($user->timezoneHistory->sole()->is($timezone))->toBeTrue()
        ->and($user->idempotencyKeys->sole()->is($key))->toBeTrue()
        ->and($habit->user->is($user))->toBeTrue()
        ->and($habit->targets->sole()->is($target))->toBeTrue()
        ->and($habit->entries->sole()->is($entry))->toBeTrue()
        ->and($habit->statusHistory->sole()->is($status))->toBeTrue()
        ->and($target->habit->is($habit))->toBeTrue()
        ->and($entry->habit->is($habit))->toBeTrue()
        ->and($status->habit->is($habit))->toBeTrue()
        ->and($timezone->user->is($user))->toBeTrue()
        ->and($key->user->is($user))->toBeTrue()
        ->and($target->target_amount)->toBe('15.000')
        ->and($entry->amount)->toBe('1.250')
        ->and($habit->version)->toBe(1)
        ->and($entry->refresh()->version)->toBe(1);
});

test('PostgreSQL enforces approved data restrictions on direct writes', function (string $model, array $attributes, string $constraint) {
    $record = $model::factory()->create();
    $rejectedWrite = fn () => DB::table($record->getTable())->where('id', $record->id)->update($attributes);

    expect(fn () => DB::transaction($rejectedWrite))->toThrow(QueryException::class, $constraint);
})->with([
    'negative display order' => [Habit::class, ['display_order' => -1], 'habits_display_order_valid'],
    'invalid color' => [Habit::class, ['color' => '#ABC'], 'habits_color_valid'],
    'unknown habit status' => [Habit::class, ['status' => 'paused'], 'habits_status_valid'],
    'invalid habit version' => [Habit::class, ['version' => 0], 'habits_version_positive'],
    'zero target' => [HabitTarget::class, ['target_amount' => '0.000'], 'habit_targets_amount_positive'],
    'unknown target period' => [HabitTarget::class, ['period' => 'hourly'], 'habit_targets_period_valid'],
    'NaN activity amount' => [HabitEntry::class, ['amount' => 'NaN'], 'habit_entries_amount_positive'],
    'negative activity amount' => [HabitEntry::class, ['amount' => '-1.000'], 'habit_entries_amount_positive'],
    'invalid entry version' => [HabitEntry::class, ['version' => 0], 'habit_entries_version_positive'],
    'unknown history status' => [HabitStatusHistory::class, ['status' => 'paused'], 'habit_status_histories_status_valid'],
    'missing tzdb release identity' => [UserTimezoneHistory::class, ['tzdb_release' => '0.system'], 'user_timezone_histories_release_valid'],
    'expiry before key creation' => [IdempotencyKey::class, ['expires_at' => '2000-01-01 00:00:00+00'], 'idempotency_keys_expiry_valid'],
]);

test('ownership foreign keys reject orphans', function (string $model, string $foreignKey) {
    $record = $model::factory()->create();
    $write = fn () => DB::table($record->getTable())->where('id', $record->id)->update([$foreignKey => -1]);

    expect(fn () => DB::transaction($write))->toThrow(QueryException::class, '23503');
})->with([
    [Habit::class, 'user_id'],
    [HabitTarget::class, 'habit_id'],
    [HabitEntry::class, 'habit_id'],
    [HabitStatusHistory::class, 'habit_id'],
    [UserTimezoneHistory::class, 'user_id'],
    [IdempotencyKey::class, 'user_id'],
]);

test('an owned parent cannot be deleted while a dependent record exists', function (string $model, string $foreignKey, string $parentTable) {
    $record = $model::factory()->create();
    $delete = fn () => DB::table($parentTable)->where('id', $record->{$foreignKey})->delete();

    expect(fn () => DB::transaction($delete))->toThrow(QueryException::class, '23503');
    expect($record->fresh())->not->toBeNull();
})->with([
    [Habit::class, 'user_id', 'users'],
    [HabitTarget::class, 'habit_id', 'habits'],
    [HabitEntry::class, 'habit_id', 'habits'],
    [HabitStatusHistory::class, 'habit_id', 'habits'],
    [UserTimezoneHistory::class, 'user_id', 'users'],
    [IdempotencyKey::class, 'user_id', 'users'],
]);

test('target and timezone histories accept adjacent intervals and reject overlap', function (
    string $model, string $ownerColumn, string $exclusion, string $intervalCheck
) {
    $first = $model::factory()->create([
        'effective_from' => '2025-01-01 00:00:00+00',
        'effective_until' => '2025-01-02 00:00:00+00',
    ]);
    $next = $model::factory()->create([
        $ownerColumn => $first->{$ownerColumn},
        'effective_from' => '2025-01-02 00:00:00+00',
    ]);

    $overlap = fn () => $model::factory()->create([
        $ownerColumn => $first->{$ownerColumn},
        'effective_from' => '2025-01-03 00:00:00+00',
    ]);
    $emptyInterval = fn () => $model::factory()->create([
        $ownerColumn => $first->{$ownerColumn},
        'effective_from' => '2025-01-01 00:00:00+00',
        'effective_until' => '2025-01-01 00:00:00+00',
    ]);

    expect(fn () => DB::transaction($overlap))->toThrow(QueryException::class, $exclusion);
    expect(fn () => DB::transaction($emptyInterval))->toThrow(QueryException::class, $intervalCheck);

    $otherOwner = $model::factory()->create(['effective_from' => '2025-01-02 00:00:00+00']);
    expect($next->effective_until)->toBeNull()
        ->and($otherOwner->{$ownerColumn})->not->toBe($next->{$ownerColumn});
})->with([
    [HabitTarget::class, 'habit_id', 'habit_targets_no_overlap', 'habit_targets_interval_valid'],
    [UserTimezoneHistory::class, 'user_id', 'user_timezone_histories_no_overlap', 'user_timezone_histories_interval_valid'],
]);

test('status changes are unique per habit and instant', function () {
    $status = HabitStatusHistory::factory()->create();
    $sameInstant = fn () => HabitStatusHistory::factory()->create([
        'habit_id' => $status->habit_id,
        'effective_at' => $status->effective_at,
        'status' => 'archived',
    ]);

    expect(fn () => DB::transaction($sameInstant))->toThrow(QueryException::class, 'habit_status_histories_habit_effective_unique');
});

test('idempotency keys are unique per user and survive deletion of the recorded entry', function () {
    $entry = HabitEntry::factory()->create();
    $key = IdempotencyKey::factory()->create([
        'user_id' => $entry->habit->user_id,
        'resource_id' => $entry->id,
    ]);
    $duplicate = fn () => IdempotencyKey::factory()->create(['user_id' => $key->user_id, 'key' => $key->key]);

    expect(fn () => DB::transaction($duplicate))->toThrow(QueryException::class, 'idempotency_keys_user_key_unique');
    $otherUserKey = IdempotencyKey::factory()->create(['key' => $key->key]);

    $entry->delete();

    expect($key->refresh()->resource_id)->toBe($entry->id)
        ->and($otherUserKey->user_id)->not->toBe($key->user_id);
});
