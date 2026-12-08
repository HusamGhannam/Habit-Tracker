<?php

use App\Models\Habit;
use App\Models\HabitEntry;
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
    $this->travelTo(CarbonImmutable::parse('2026-06-08T00:00:00Z'));
    $this->owner = User::factory()->create();
    UserTimezoneHistory::factory()->for($this->owner)->create(['effective_from' => '2026-01-01T00:00:00Z']);
    $this->actingAs($this->owner, 'web');
    $this->habitId = $this->postJson('/api/v1/habits', [
        'name' => 'Reading',
        'unit' => 'pages',
        'allows_decimal' => false,
        'icon' => 'book',
        'color' => '#336699',
        'target' => ['amount' => '10', 'period' => 'daily'],
    ], ['Idempotency-Key' => (string) Str::uuid()])->assertCreated()->json('data.id');
    $this->entryPath = "/api/v1/habits/{$this->habitId}/entries";
    $this->travelTo(CarbonImmutable::parse('2026-06-08T12:00:00.123456Z'));
});

test('an entry defaults performed time once, permanently locks the habit and returns exact progress', function () {
    $response = $this->postJson($this->entryPath, ['amount' => '12', 'note' => 'At the library'], [
        'Idempotency-Key' => (string) Str::uuid(),
    ])->assertCreated()
        ->assertJsonPath('data.entry.performed_at', '2026-06-08T12:00:00.123456Z')
        ->assertJsonPath('data.entry.created_at', '2026-06-08T12:00:00.123456Z')
        ->assertJsonPath('data.habit_summary.progress.amount', '12.000')
        ->assertJsonPath('data.habit_summary.progress.percentage', 120)
        ->assertJsonPath('data.habit_summary.progress.status', 'exceeded')
        ->assertJsonPath('data.habit_summary.streaks.perfect_streak', 1)
        ->assertJsonPath('data.habit_summary.streaks.provisional', true)
        ->assertJsonPath('data.habit_summary.unit_locked', true);

    $entry = HabitEntry::findOrFail($response->json('data.entry.id'));
    expect($entry->habit->unit_locked_at->equalTo($entry->created_at))->toBeTrue();
    expect($entry->habit->version)->toBe(2);
    $this->getJson("/api/v1/entries/{$entry->id}")->assertOk()->assertHeader('ETag', '"entry-'.$entry->id.'-v1"')
        ->assertJsonPath('data.note', 'At the library');
});

test('idempotent replay returns latest data before checking archived status and rejects a different payload or path', function () {
    $headers = ['Idempotency-Key' => (string) Str::uuid()];
    $entry = $this->postJson($this->entryPath, ['amount' => '2'], $headers)->assertCreated()->json('data.entry');
    $this->travelTo(CarbonImmutable::parse('2026-06-08T13:00:00Z'));
    $this->patchJson("/api/v1/entries/{$entry['id']}", ['amount' => '3', 'version' => 1])->assertOk();
    $this->postJson("/api/v1/habits/{$this->habitId}/archive", ['version' => 2])->assertOk();

    $this->postJson($this->entryPath, ['amount' => '2', 'performed_at' => $entry['performed_at']], $headers)
        ->assertConflict()->assertJsonPath('error.code', 'IDEMPOTENCY_KEY_CONFLICT');
    $otherHabit = Habit::factory()->for($this->owner, 'user')->create();
    $this->postJson("/api/v1/habits/{$otherHabit->id}/entries", ['amount' => '2'], $headers)
        ->assertConflict()->assertJsonPath('error.code', 'IDEMPOTENCY_KEY_CONFLICT');
    $this->postJson($this->entryPath, ['amount' => '2'], $headers)->assertOk()->assertJsonPath('meta.idempotency_replayed', true)
        ->assertJsonPath('data.entry.amount', '3.000')->assertJsonPath('data.entry.performed_at', $entry['performed_at'])
        ->assertJsonPath('data.habit_summary.progress', null);
    $this->postJson($this->entryPath, ['amount' => '2'], ['Idempotency-Key' => (string) Str::uuid()])
        ->assertConflict()->assertJsonPath('error.code', 'HABIT_ARCHIVED');
    expect(HabitEntry::query()->where('habit_id', $this->habitId)->count())->toBe(1);
});

test('the delete precondition accepts only the current entry ETag and retains the replay record and lock', function () {
    $headers = ['Idempotency-Key' => (string) Str::uuid()];
    $entry = $this->postJson($this->entryPath, ['amount' => '10'], $headers)->assertCreated()->json('data.entry');
    $url = '/api/v1/entries/'.$entry['id'];

    $this->deleteJson($url)->assertStatus(428);
    $this->deleteJson($url, [], ['If-Match' => '*'])->assertStatus(412);
    $firstTag = $this->getJson($url)->assertOk()->headers->get('ETag');
    $this->patchJson($url, ['amount' => '11', 'version' => 1])->assertOk()->assertJsonPath('data.entry.version', 2);
    $this->deleteJson($url, [], ['If-Match' => $firstTag])->assertStatus(412);
    $currentTag = $this->getJson($url)->assertOk()->headers->get('ETag');
    $this->deleteJson($url, [], ['If-Match' => $currentTag])->assertOk()
        ->assertJsonPath('data.deleted_entry_id', $entry['id'])
        ->assertJsonPath('data.habit_summary.unit_locked', true)
        ->assertJsonPath('data.habit_summary.progress.amount', '0.000');
    $this->getJson($url)->assertNotFound();
    $this->postJson($this->entryPath, ['amount' => '10'], $headers)
        ->assertGone()->assertJsonPath('error.code', 'PROCESSED_RESOURCE_DELETED');
    $this->patchJson("/api/v1/habits/{$this->habitId}", ['version' => 2, 'unit' => 'books'])
        ->assertConflict()->assertJsonPath('error.code', 'UNIT_LOCKED');
});

test('create and edits enforce historical and current activity restrictions', function () {
    $headers = ['Idempotency-Key' => (string) Str::uuid()];
    $this->postJson($this->entryPath, ['amount' => '2', 'performed_at' => '2026-06-08T12:00:00.123457Z'], $headers)
        ->assertUnprocessable()->assertJsonPath('error.code', 'FUTURE_ACTIVITY');
    $this->postJson($this->entryPath, ['amount' => '2', 'performed_at' => '2026-06-07T23:59:59.999999Z'], $headers)
        ->assertUnprocessable()->assertJsonPath('error.code', 'ACTIVITY_BEFORE_HABIT_START');
    $this->postJson($this->entryPath, ['amount' => '2', 'performed_at' => '2026-06-08T08:00:00'], $headers)->assertUnprocessable();
    $this->postJson($this->entryPath, ['amount' => '2', 'performed_at' => '2026-02-31T08:00:00Z'], $headers)->assertUnprocessable();
    $this->postJson($this->entryPath, ['amount' => '2.001'], $headers)
        ->assertUnprocessable()->assertJsonPath('error.code', 'INVALID_AMOUNT_PRECISION');

    $entry = $this->postJson($this->entryPath, ['amount' => '2', 'performed_at' => '2026-06-08T02:00:00+02:00'], $headers)
        ->assertCreated()->assertJsonPath('data.entry.performed_at', '2026-06-08T00:00:00.000000Z')->json('data.entry');
    $url = '/api/v1/entries/'.$entry['id'];

    $this->postJson("/api/v1/habits/{$this->habitId}/archive", ['version' => 2])->assertOk();
    $this->patchJson($url, ['note' => 'Rejected', 'version' => 1])->assertConflict()->assertJsonPath('error.code', 'HABIT_ARCHIVED');
    $this->deleteJson($url, [], ['If-Match' => '"entry-'.$entry['id'].'-v1"'])
        ->assertConflict()->assertJsonPath('error.code', 'HABIT_ARCHIVED');
    $this->travelTo(CarbonImmutable::parse('2026-06-08T15:00:00Z'));
    $this->postJson("/api/v1/habits/{$this->habitId}/restore", ['version' => 3])->assertOk();

    $this->patchJson($url, ['performed_at' => '2026-06-08T12:00:00.123456Z', 'version' => 1])
        ->assertUnprocessable()->assertJsonPath('error.code', 'ACTIVITY_DURING_ARCHIVAL');
    $this->patchJson($url, ['performed_at' => '2026-06-08T15:00:00Z', 'version' => 1, 'note' => null])->assertOk()
        ->assertJsonPath('data.entry.created_at', $entry['created_at'])->assertJsonPath('data.entry.version', 2);
    $this->patchJson($url, ['amount' => '3', 'version' => 1])->assertConflict()->assertJsonPath('error.code', 'VERSION_CONFLICT');
    $this->patchJson($url, ['version' => 2, 'habit_id' => 1])->assertUnprocessable();
});

test('different keys preserve independent entries with the same amount and time', function () {
    $base = ['amount' => '4', 'performed_at' => '2026-06-08T08:00:00Z'];
    $first = $this->postJson($this->entryPath, $base, ['Idempotency-Key' => (string) Str::uuid()])->assertCreated();
    $second = $this->postJson($this->entryPath, $base, ['Idempotency-Key' => (string) Str::uuid()])
        ->assertCreated()->assertJsonPath('data.habit_summary.progress.amount', '8.000');
    expect($second->json('data.entry.id'))->not->toBe($first->json('data.entry.id'));
});

test('foreign entry, habit and key combinations do not permit cross-owner access', function () {
    $entry = HabitEntry::factory()->create();
    $url = '/api/v1/entries/'.$entry->id;
    $this->getJson($url)->assertNotFound();
    $this->patchJson($url, ['version' => 1, 'amount' => '2'])->assertNotFound();
    $this->deleteJson($url)->assertNotFound();
    $this->postJson("/api/v1/habits/{$entry->habit_id}/entries", ['amount' => '2'], ['Idempotency-Key' => (string) Str::uuid()])
        ->assertNotFound();
});

test('a record failure rolls back the entry and its first-entry measurement lock', function () {
    IdempotencyKey::creating(fn () => throw new RuntimeException('fixture key write failure'));

    $this->postJson($this->entryPath, ['amount' => '2'], ['Idempotency-Key' => (string) Str::uuid()])->assertInternalServerError();
    $habit = Habit::findOrFail($this->habitId);
    expect($habit->entries()->count())->toBe(0)
        ->and($habit->unit_locked_at)->toBeNull()
        ->and($habit->version)->toBe(1);
});

test('first-entry lock removes pending measurement while preserving a compatible scheduled target', function () {
    $path = "/api/v1/habits/{$this->habitId}";
    $this->patchJson($path, ['version' => 1, 'unit' => 'minutes', 'allows_decimal' => true])->assertOk();
    $this->putJson($path.'/pending-target', ['version' => 2, 'amount' => '30', 'period' => 'weekly'])->assertOk();

    $this->postJson($this->entryPath, ['amount' => '1'], ['Idempotency-Key' => (string) Str::uuid()])
        ->assertCreated()->assertJsonPath('data.habit_summary.unit', 'pages')->assertJsonPath('data.habit_summary.version', 4);
    $pending = Habit::findOrFail($this->habitId)->targets()->orderByDesc('effective_from')->firstOrFail();
    expect($pending->unit)->toBe('pages')->and($pending->allows_decimal)->toBeFalse()
        ->and($pending->target_amount)->toBe('30.000')->and($pending->period)->toBe('weekly');
});

test('a pending amount incompatible with the lock is discarded while its frequency is preserved', function () {
    $path = "/api/v1/habits/{$this->habitId}";
    $this->patchJson($path, ['version' => 1, 'unit' => 'minutes', 'allows_decimal' => true])->assertOk();
    $this->putJson($path.'/pending-target', ['version' => 2, 'amount' => '30.25', 'period' => 'weekly'])->assertOk();
    $this->postJson($this->entryPath, ['amount' => '1'], ['Idempotency-Key' => (string) Str::uuid()])->assertCreated();

    $pending = Habit::findOrFail($this->habitId)->targets()->orderByDesc('effective_from')->firstOrFail();
    expect($pending->target_amount)->toBe('10.000')->and($pending->period)->toBe('weekly')->and($pending->unit)->toBe('pages');
});

test('entry expiry pruning retains unexpired keys', function () {
    $keys = [
        IdempotencyKey::factory()->for($this->owner)->create(['created_at' => now()->subDays(8), 'expires_at' => now()]),
        IdempotencyKey::factory()->for($this->owner)->create(['expires_at' => now()->addDay()]),
    ];
    $this->artisan('habits:prune-idempotency')->expectsOutput('Removed 1 expired idempotency record(s).')->assertSuccessful();

    expect($keys[0]->fresh())->toBeNull()->and($keys[1]->fresh())->not->toBeNull();
});

test('moving an entry across a period boundary recalculates both the old and the current period', function () {
    $first = $this->postJson($this->entryPath, ['amount' => '10'], ['Idempotency-Key' => (string) Str::uuid()])
        ->assertCreated()->json('data.entry');
    $this->travelTo(CarbonImmutable::parse('2026-06-09T12:00:00Z'));

    $this->postJson($this->entryPath, ['amount' => '10'], ['Idempotency-Key' => (string) Str::uuid()])
        ->assertCreated()->assertJsonPath('data.habit_summary.progress.amount', '10.000')
        ->assertJsonPath('data.habit_summary.streaks.perfect_streak', 2);

    $this->patchJson('/api/v1/entries/'.$first['id'], ['version' => 1, 'performed_at' => '2026-06-09T00:00:00Z'])
        ->assertOk()->assertJsonPath('data.entry.created_at', $first['created_at'])
        ->assertJsonPath('data.habit_summary.progress.amount', '20.000')
        ->assertJsonPath('data.habit_summary.progress.status', 'exceeded')
        ->assertJsonPath('data.habit_summary.streaks.perfect_streak', 1);
});

test('backdating across an activated unit change uses the historical precision and locks the current definition', function () {
    $this->patchJson("/api/v1/habits/{$this->habitId}", ['version' => 1, 'unit' => 'minutes', 'allows_decimal' => true])
        ->assertOk();
    $this->travelTo(CarbonImmutable::parse('2026-06-09T12:00:00Z'));

    $headers = ['Idempotency-Key' => (string) Str::uuid()];
    $at = '2026-06-08T20:00:00Z';
    $this->postJson($this->entryPath, ['amount' => '2.5', 'performed_at' => $at], $headers)
        ->assertUnprocessable()->assertJsonPath('error.code', 'INVALID_AMOUNT_PRECISION');

    $past = $this->postJson($this->entryPath, ['amount' => '2', 'performed_at' => $at], $headers)
        ->assertCreated()->assertJsonPath('data.habit_summary.unit', 'minutes')
        ->assertJsonPath('data.habit_summary.progress.amount', '0.000')->json('data.entry');

    $this->postJson($this->entryPath, ['amount' => '2.5'], ['Idempotency-Key' => (string) Str::uuid()])
        ->assertCreated()->assertJsonPath('data.habit_summary.progress.amount', '2.500');

    $this->patchJson('/api/v1/entries/'.$past['id'], ['version' => 1, 'amount' => '2.5'])
        ->assertUnprocessable()->assertJsonPath('error.code', 'INVALID_AMOUNT_PRECISION');

    $habit = Habit::findOrFail($this->habitId);
    expect($habit->unit)->toBe('minutes')
        ->and($habit->targets()->oldest('effective_from')->firstOrFail()->unit)->toBe('pages');
});

test('an expired entry key can be reused while a retained key remains tied to its canonical note', function () {
    $headers = ['Idempotency-Key' => (string) Str::uuid()];
    $first = $this->postJson($this->entryPath, ['amount' => '1'], $headers)->assertCreated()->json('data.entry.id');

    $this->postJson($this->entryPath, ['amount' => '1', 'note' => null], $headers)
        ->assertConflict()->assertJsonPath('error.code', 'IDEMPOTENCY_KEY_CONFLICT');
    $this->travelTo(CarbonImmutable::parse('2026-06-15T12:00:00.123456Z'));

    $second = $this->postJson($this->entryPath, ['amount' => '1', 'note' => null], $headers)->assertCreated()->json('data.entry.id');
    expect($second)->not->toBe($first);
});

test('entry edits with unchanged data preserve the version and ETag', function () {
    $entry = $this->postJson($this->entryPath, ['amount' => '1'], ['Idempotency-Key' => (string) Str::uuid()])
        ->assertCreated()->json('data.entry');
    $url = '/api/v1/entries/'.$entry['id'];
    $etag = $this->getJson($url)->assertOk()->headers->get('ETag');
    $this->travelTo(CarbonImmutable::parse('2026-06-08T14:00:00Z'));
    $this->patchJson($url, [
        'version' => 1,
        'amount' => '1.000',
        'performed_at' => $entry['performed_at'],
    ])->assertOk()->assertJsonPath('data.entry.version', 1)->assertJsonPath('data.entry.updated_at', $entry['updated_at']);
    $this->getJson($url)->assertOk()->assertHeader('ETag', $etag);
});
