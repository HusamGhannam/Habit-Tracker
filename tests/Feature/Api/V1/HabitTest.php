<?php

use App\Models\Habit;
use App\Models\IdempotencyKey;
use App\Models\User;
use App\Models\UserTimezoneHistory;
use Carbon\CarbonImmutable;
use Illuminate\Foundation\Testing\DatabaseTransactions;
use Illuminate\Support\Str;
use Tests\Support\UsesTimezoneArchive;

uses(DatabaseTransactions::class, UsesTimezoneArchive::class);

beforeEach(function () {
    config(['sanctum.stateful' => ['localhost']]);
    $this->withHeaders(['Origin' => 'http://localhost']);
    $this->travelTo(CarbonImmutable::parse('2026-06-10T12:00:00.123456Z'));
    $this->owner = User::factory()->create();
    UserTimezoneHistory::factory()->for($this->owner)->create(['effective_from' => '2026-01-01T00:00:00Z']);
    $this->actingAs($this->owner, 'web');

    $this->definition = [
        'name' => 'Reading',
        'unit' => 'pages',
        'allows_decimal' => false,
        'icon' => 'book',
        'color' => '#336699',
        'target' => ['amount' => '10', 'period' => 'daily'],
    ];
});

function createHabitForApiTest($test, array $fields = []): int
{
    return $test->postJson('/api/v1/habits', array_replace($test->definition, $fields), [
        'Idempotency-Key' => (string) Str::uuid(),
    ])->assertCreated()->json('data.id');
}

test('creation atomically writes the habit, initial status, target and key with one evaluation instant', function () {
    $key = (string) Str::uuid();
    $response = $this->postJson('/api/v1/habits', $this->definition, ['Idempotency-Key' => $key])
        ->assertCreated()->assertJsonPath('meta.idempotency_replayed', false)->assertJsonPath('data.current_target.amount', '10.000')
        ->assertJsonPath('data.current_target.effective_from', '2026-06-10T12:00:00.123456Z');

    $habit = Habit::findOrFail($response->json('data.id'));
    expect($habit->user_id)->toBe($this->owner->id)
        ->and($habit->statusHistory()->sole()->effective_at->equalTo($habit->start_at))->toBeTrue()
        ->and($habit->targets()->sole()->effective_from->equalTo($habit->start_at))->toBeTrue()
        ->and($this->owner->idempotencyKeys()->sole()->key)->toBe($key)
        ->and($this->owner->refresh()->version)->toBe(2);
});

test('idempotency replays the latest representation and distinguishes omission from null', function () {
    $headers = ['Idempotency-Key' => (string) Str::uuid()];
    $id = $this->postJson('/api/v1/habits', $this->definition, $headers)->assertCreated()->json('data.id');
    $this->patchJson("/api/v1/habits/{$id}", ['name' => 'Changed', 'version' => 1])->assertOk();
    $reordered = array_reverse($this->definition, true);
    $reordered['target'] = array_reverse($reordered['target'], true);
    $this->postJson('/api/v1/habits', $reordered, $headers)
        ->assertOk()->assertJsonPath('data.id', $id)->assertJsonPath('data.name', 'Changed')
        ->assertJsonPath('data.version', 2)->assertJsonPath('meta.idempotency_replayed', true);
    $this->postJson('/api/v1/habits', [...$this->definition, 'description' => null], $headers)
        ->assertConflict()->assertJsonPath('error.code', 'IDEMPOTENCY_KEY_CONFLICT');
    expect($this->owner->habits()->count())->toBe(1)->and($this->owner->refresh()->version)->toBe(2);
});

test('key expiry permits a new request and a removed resource cannot be recreated during retention', function () {
    $key = (string) Str::uuid();
    $headers = ['Idempotency-Key' => $key];
    $first = $this->postJson('/api/v1/habits', $this->definition, $headers)->assertCreated()->json('data.id');

    // Model a retained tombstone without deleting actual habit data.
    IdempotencyKey::query()->where('key', $key)->update(['resource_id' => PHP_INT_MAX]);
    $this->postJson('/api/v1/habits', $this->definition, $headers)
        ->assertGone()->assertJsonPath('error.code', 'PROCESSED_RESOURCE_DELETED');

    $this->travelTo(CarbonImmutable::parse('2026-06-17T12:00:00.123456Z'));
    $created = $this->postJson('/api/v1/habits', $this->definition, $headers)->assertCreated()->json('data.id');
    expect($created)->not->toBe($first)->and($this->owner->habits()->count())->toBe(2);
});

test('invalid input and a failing final key write leave no partial creation', function () {
    $headers = ['Idempotency-Key' => (string) Str::uuid()];
    $this->postJson('/api/v1/habits', $this->definition)->assertBadRequest()->assertJsonPath('error.code', 'IDEMPOTENCY_KEY_REQUIRED');
    $this->postJson('/api/v1/habits', [...$this->definition, 'target' => ['amount' => '0.500', 'period' => 'daily']], $headers)
        ->assertUnprocessable()->assertJsonStructure(['error' => ['fields' => ['target.amount']]]);
    $this->postJson('/api/v1/habits', [...$this->definition, 'allows_decimal' => true], $headers)
        ->assertUnprocessable()->assertJsonStructure(['error' => ['fields' => ['allows_decimal']]]);

    IdempotencyKey::creating(fn () => throw new RuntimeException('fixture key write failure'));
    $this->postJson('/api/v1/habits', $this->definition, $headers)->assertInternalServerError();
    expect($this->owner->habits()->count())->toBe(0)
        ->and($this->owner->idempotencyKeys()->count())->toBe(0)
        ->and($this->owner->refresh()->version)->toBe(1);
});

test('archive and restore preserve history, reject a colliding instant, and check versions on no-ops', function () {
    $id = createHabitForApiTest($this);

    $this->postJson("/api/v1/habits/{$id}/archive", ['version' => 1])
        ->assertConflict()->assertJsonPath('error.code', 'STATUS_TIME_CONFLICT');
    $this->travelTo(CarbonImmutable::parse('2026-06-10T12:00:00.123457Z'));
    $this->postJson("/api/v1/habits/{$id}/archive", ['version' => 1])
        ->assertOk()->assertJsonPath('data.status', 'archived')->assertJsonPath('data.version', 2);
    $this->postJson("/api/v1/habits/{$id}/archive", ['version' => 2])->assertOk()->assertJsonPath('data.version', 2);
    $this->postJson("/api/v1/habits/{$id}/archive", ['version' => 1])
        ->assertConflict()->assertJsonPath('error.code', 'VERSION_CONFLICT');
    $this->getJson('/api/v1/habits')->assertOk()->assertJsonCount(0, 'data');
    $this->getJson('/api/v1/habits?status=archived')->assertOk()->assertJsonPath('data.0.id', $id);

    $this->travelTo(CarbonImmutable::parse('2026-06-11T09:00:00Z'));
    $this->postJson("/api/v1/habits/{$id}/restore", ['version' => 2])
        ->assertOk()->assertJsonPath('data.status', 'active')->assertJsonPath('data.version', 3);
    $this->getJson("/api/v1/habits/{$id}/status-history")->assertOk()->assertJsonCount(3, 'data')
        ->assertJsonPath('data.1.effective_at', '2026-06-10T12:00:00.123457Z');
    expect($this->owner->refresh()->version)->toBe(4);
});

test('habit reads and mutations are owner scoped and list filters are applied to the active target', function () {
    $weekly = createHabitForApiTest($this, ['name' => 'Reading 50% weekly', 'target' => ['amount' => '10', 'period' => 'weekly']]);
    createHabitForApiTest($this, ['name' => 'Writing daily']);
    $other = Habit::factory()->create();

    $this->getJson('/api/v1/habits?period=weekly&search=50%25&sort=name')->assertOk()->assertJsonCount(1, 'data')
        ->assertJsonPath('data.0.id', $weekly);
    foreach (['status-history', 'targets'] as $path) {
        $this->getJson("/api/v1/habits/{$other->id}/{$path}")->assertNotFound();
    }
    $this->patchJson("/api/v1/habits/{$other->id}", ['version' => 1, 'name' => 'Unowned'])->assertNotFound();
    $this->postJson("/api/v1/habits/{$other->id}/archive", ['version' => 1])->assertNotFound();
    $this->putJson("/api/v1/habits/{$other->id}/pending-target", ['version' => 1, 'amount' => '20', 'period' => 'daily'])->assertNotFound();
});

test('reordering is atomic, requires complete membership, and invalidates a stale user revision on creation', function () {
    $first = createHabitForApiTest($this);
    $second = createHabitForApiTest($this, ['name' => 'Writing']);
    $other = Habit::factory()->create();

    $this->putJson('/api/v1/habits/order', ['habit_ids' => [$second], 'version' => 3])->assertUnprocessable();
    $this->putJson('/api/v1/habits/order', ['habit_ids' => [$other->id, $second], 'version' => 3])->assertNotFound();
    $this->putJson('/api/v1/habits/order', ['habit_ids' => [$second, $first], 'version' => 3])
        ->assertOk()->assertExactJson(['data' => ['habit_ids' => [$second, $first], 'version' => 4]]);
    $this->putJson('/api/v1/habits/order', ['habit_ids' => [$second, $first], 'version' => 4])->assertOk()->assertJsonPath('data.version', 4);
    createHabitForApiTest($this, ['name' => 'Walking']);
    $this->putJson('/api/v1/habits/order', ['habit_ids' => [$first, $second], 'version' => 4])->assertConflict();
    $this->getJson('/api/v1/habits')->assertOk()->assertJsonPath('data.0.id', $second)->assertJsonPath('data.1.id', $first);
});

test('target changes replace one pending target and leave activated amounts unchanged', function () {
    $id = createHabitForApiTest($this);
    $route = "/api/v1/habits/{$id}/pending-target";
    $first = $this->putJson($route, ['version' => 1, 'amount' => '20', 'period' => 'weekly'])->assertOk()
        ->assertJsonPath('data.current_target.amount', '10.000')
        ->assertJsonPath('data.pending_target.effective_from', '2026-06-11T00:00:00.000000Z')
        ->assertJsonPath('data.initial_partial_period', true)
        ->assertJsonPath('data.streaks_will_restart', true)
        ->json('data.pending_target.id');

    $this->putJson($route, ['version' => 2, 'amount' => '25', 'period' => 'daily'])->assertOk()
        ->assertJsonPath('data.pending_target.id', $first)->assertJsonPath('data.pending_target.amount', '25.000')
        ->assertJsonPath('data.streaks_will_restart', false)->assertJsonPath('data.initial_partial_period', false);
    $this->putJson($route, ['version' => 3, 'amount' => '25.0', 'period' => 'daily'])->assertOk()->assertJsonPath('data.version', 3);
    $this->putJson($route, ['version' => 3, 'amount' => '10', 'period' => 'daily'])->assertOk()->assertJsonPath('data.pending_target.id', $first);

    $this->travelTo(CarbonImmutable::parse('2026-06-11T00:00:00Z'));
    $this->getJson("/api/v1/habits/{$id}/targets")->assertOk()
        ->assertJsonPath('data.current.id', $first)->assertJsonPath('data.pending', null)
        ->assertJsonPath('data.history.0.amount', '10.000');
});

test('a pre-entry unit change is prospective and the first-entry lock blocks later changes', function () {
    $id = createHabitForApiTest($this);
    $route = "/api/v1/habits/{$id}";

    $this->patchJson($route, ['version' => 1, 'unit' => 'minutes', 'allows_decimal' => true])
        ->assertOk()->assertJsonPath('data.unit', 'pages')->assertJsonPath('data.pending_target.effective_from', '2026-06-11T00:00:00.000000Z');
    $habit = Habit::findOrFail($id);
    expect($habit->targets()->oldest('effective_from')->first()->unit)->toBe('pages')
        ->and($habit->targets()->latest('effective_from')->first()->unit)->toBe('minutes');

    $this->travelTo(CarbonImmutable::parse('2026-06-11T00:00:00Z'));
    $this->getJson('/api/v1/habits')->assertOk()->assertJsonPath('data.0.unit', 'minutes');
    $habit->unit_locked_at = CarbonImmutable::now('UTC');
    $habit->save();
    $this->patchJson($route, ['version' => 2, 'unit' => 'hours'])->assertConflict()->assertJsonPath('error.code', 'UNIT_LOCKED');
    $this->patchJson($route, ['version' => 2, 'name' => 'Time spent'])->assertOk()->assertJsonPath('data.unit_locked', true);
});

test('a new pending target takes an already scheduled timezone change into account', function () {
    $id = createHabitForApiTest($this, ['target' => ['amount' => '10', 'period' => 'weekly']]);
    $this->putJson('/api/v1/me/timezone', ['version' => 2, 'timezone' => 'America/New_York'])->assertOk();

    $this->putJson("/api/v1/habits/{$id}/pending-target", ['version' => 1, 'amount' => '25', 'period' => 'daily'])
        ->assertOk()->assertJsonPath('data.pending_target.effective_from', '2026-06-15T04:00:00.000000Z');
});

test('archival and restoration invalidate previously captured ordering revisions', function () {
    $id = createHabitForApiTest($this);

    $this->travelTo(CarbonImmutable::parse('2026-06-11T09:00:00Z'));
    $this->postJson("/api/v1/habits/{$id}/archive", ['version' => 1])->assertOk();
    $this->putJson('/api/v1/habits/order', ['habit_ids' => [$id], 'version' => 2])
        ->assertConflict()->assertJsonPath('error.code', 'VERSION_CONFLICT');

    $this->travelTo(CarbonImmutable::parse('2026-06-11T10:00:00Z'));
    $this->postJson("/api/v1/habits/{$id}/restore", ['version' => 2])->assertOk();
    $this->putJson('/api/v1/habits/order', ['habit_ids' => [], 'version' => 3])
        ->assertConflict()->assertJsonPath('error.code', 'VERSION_CONFLICT');
    $this->putJson('/api/v1/habits/order', ['habit_ids' => [$id], 'version' => 4])
        ->assertOk()->assertJsonPath('data.version', 4);
});

test('the habit payload supports an empty icon as allowed by OpenAPI', function () {
    $id = createHabitForApiTest($this, ['icon' => '']);
    $this->getJson('/api/v1/habits')->assertOk()->assertJsonPath('data.0.id', $id)->assertJsonPath('data.0.icon', '');
    $this->patchJson("/api/v1/habits/{$id}", ['version' => 1, 'icon' => null])->assertUnprocessable();
});
