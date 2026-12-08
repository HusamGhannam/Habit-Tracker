<?php

use App\Models\User;
use App\Models\UserTimezoneHistory;
use App\Services\EntryService;
use App\Services\HabitService;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Str;
use Tests\Support\PostgresRace;
use Tests\Support\UsesTimezoneArchive;

uses(UsesTimezoneArchive::class);

beforeEach(function () {
    // Each worker needs committed fixtures. Cleanup below is restricted to these test-owned rows.
    $this->raceOwner = User::factory()->create();
    UserTimezoneHistory::factory()->for($this->raceOwner)->create(['effective_from' => '2020-01-01T00:00:00Z']);
    $this->raceHabit = app(HabitService::class)->create($this->raceOwner, (string) Str::uuid(), [
        'name' => 'Concurrent activity',
        'unit' => 'pages',
        'allows_decimal' => false,
        'icon' => 'book',
        'color' => '#227744',
        'target' => ['amount' => '10', 'period' => 'daily'],
    ])->definition->habit;
});

afterEach(function () {
    if (! isset($this->raceOwner)) {
        return;
    }

    DB::transaction(function (): void {
        $ids = $this->raceOwner->habits()->pluck('id');
        foreach (['habit_entries', 'habit_status_histories', 'habit_targets'] as $table) {
            DB::table($table)->whereIn('habit_id', $ids)->delete();
        }
        $this->raceOwner->habits()->delete();
        $this->raceOwner->timezoneHistory()->delete();
        $this->raceOwner->idempotencyKeys()->delete();
        $this->raceOwner->delete();
    });
});

function raceEntryMutations($test, string $first, array $firstInput, string $second, array $secondInput): array
{
    $user = $test->raceOwner->id;
    $habit = $test->raceHabit->id;

    return PostgresRace::run('tests/Fixtures/entry-mutation-worker.php',
        [$first, $user, $habit, json_encode($firstInput, JSON_THROW_ON_ERROR)],
        [$second, $user, $habit, json_encode($secondInput, JSON_THROW_ON_ERROR)],
        ['HABIT_TZDB_ARCHIVE' => config('habits.tzdb_archive'), 'HABIT_TZDB_RELEASE' => config('habits.tzdb_release')],
    );
}

test('overlapping requests with one entry key commit one row and replay it', function () {
    $input = ['key' => (string) Str::uuid()];
    [$created, $replayed] = raceEntryMutations($this, 'create', $input, 'create', $input);

    $entry = $this->raceHabit->entries()->sole();
    expect($created)->toBe(['status' => 201, 'id' => $entry->id])
        ->and($replayed)->toBe(['status' => 200, 'id' => $entry->id])
        ->and($this->raceHabit->refresh()->version)->toBe(2)
        ->and($this->raceOwner->idempotencyKeys()->where('resource_type', 'habit_entry')->count())->toBe(1);
});

test('overlapping stale edits yield one committed change and one version conflict', function () {
    $entry = app(EntryService::class)->create($this->raceOwner, (string) $this->raceHabit->id, (string) Str::uuid(), ['amount' => '2'])->entry;
    [$winner, $loser] = raceEntryMutations($this, 'edit', ['id' => $entry->id, 'amount' => '3'], 'edit', ['id' => $entry->id, 'amount' => '4']);

    expect($winner)->toBe(['status' => 200, 'version' => 2])
        ->and($loser)->toBe(['status' => 409, 'code' => 'VERSION_CONFLICT'])
        ->and($entry->refresh()->amount)->toBe('3.000');
});

test('an archive that obtains the user lock first blocks the overlapping entry', function () {
    [$archive, $entry] = raceEntryMutations($this, 'archive', [], 'create', ['key' => (string) Str::uuid()]);

    expect($archive)->toBe(['status' => 200, 'version' => 2])
        ->and($entry)->toBe(['status' => 409, 'code' => 'HABIT_ARCHIVED'])
        ->and($this->raceHabit->entries()->count())->toBe(0)
        ->and($this->raceHabit->refresh()->unit_locked_at)->toBeNull();
});

test('a first entry racing a unit schedule preserves the effective unit and removes the incompatible pending change', function () {
    [$scheduled, $entry] = raceEntryMutations($this, 'unit', [], 'create', ['key' => (string) Str::uuid()]);

    expect($scheduled)->toBe(['status' => 200, 'version' => 2])
        ->and($entry['status'])->toBe(201)
        ->and($this->raceHabit->refresh()->unit)->toBe('pages')
        ->and($this->raceHabit->unit_locked_at)->not->toBeNull()
        ->and($this->raceHabit->targets()->sole()->effective_until)->toBeNull();
});

test('a failed post-commit summary can be retried without another entry', function () {
    config(['sanctum.stateful' => ['localhost']]);
    $this->actingAs($this->raceOwner, 'web');
    $path = "/api/v1/habits/{$this->raceHabit->id}/entries";
    $headers = ['Origin' => 'http://localhost', 'Idempotency-Key' => (string) Str::uuid()];
    $archive = config('habits.tzdb_archive');

    config(['habits.tzdb_archive' => $archive.'/missing']);
    $this->postJson($path, ['amount' => '2'], $headers)->assertInternalServerError();
    $persisted = $this->raceHabit->entries()->sole();
    expect(DB::transactionLevel())->toBe(0);

    config(['habits.tzdb_archive' => $archive]);
    $this->postJson($path, ['amount' => '2'], $headers)->assertOk()->assertJsonPath('meta.idempotency_replayed', true)
        ->assertJsonPath('data.entry.id', $persisted->id)->assertJsonPath('data.habit_summary.progress.amount', '2.000');
    expect($this->raceHabit->entries()->count())->toBe(1);
});
