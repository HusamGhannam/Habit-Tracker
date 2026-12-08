<?php

use App\Models\Habit;
use App\Models\HabitEntry;
use App\Models\User;
use App\Models\UserTimezoneHistory;
use Carbon\CarbonImmutable;
use Illuminate\Foundation\Testing\DatabaseTransactions;
use Illuminate\Support\Facades\DB;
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
});

function createReadHabit($test, string $name, string $period = 'daily'): int
{
    return $test->postJson('/api/v1/habits', [
        'name' => $name, 'unit' => 'pages', 'allows_decimal' => false, 'icon' => 'book', 'color' => '#336699',
        'target' => ['amount' => '10', 'period' => $period],
    ], ['Idempotency-Key' => (string) Str::uuid()])->assertCreated()->json('data.id');
}

function recordReadActivity($test, int $habit, string $amount, ?string $performedAt = null): void
{
    $payload = ['amount' => $amount];
    if ($performedAt !== null) {
        $payload['performed_at'] = $performedAt;
    }
    $test->postJson("/api/v1/habits/{$habit}/entries", $payload, ['Idempotency-Key' => (string) Str::uuid()])->assertCreated();
}

test('dashboard caps each eligible percentage and maintains the global summary across filters', function () {
    $daily = createReadHabit($this, 'Daily');
    $weekly = createReadHabit($this, 'Weekly', 'weekly');
    $monthly = createReadHabit($this, 'Monthly', 'monthly');
    $archived = createReadHabit($this, 'Archived');

    Habit::factory()->create();
    $this->travelTo(CarbonImmutable::parse('2026-06-08T12:00:00Z'));
    recordReadActivity($this, $daily, '12');
    recordReadActivity($this, $weekly, '6');
    $this->postJson("/api/v1/habits/{$archived}/archive", ['version' => 1])->assertOk();

    $summary = ['active_habits' => 3, 'completed_habits' => 1, 'overall_progress' => 53.3333];
    $this->getJson('/api/v1/dashboard')->assertOk()->assertJsonPath('data.summary', $summary)
        ->assertJsonPath('data.habits.0.id', $daily)->assertJsonPath('data.habits.1.id', $weekly)
        ->assertJsonPath('data.habits.2.id', $monthly)->assertJsonPath('data.habits.0.progress.percentage', 120)
        ->assertJsonCount(3, 'data.habits')->assertJsonPath('meta.calculated_at', '2026-06-08T12:00:00.000000Z');

    $this->getJson('/api/v1/dashboard?period=weekly&completion=incomplete')->assertOk()
        ->assertJsonPath('data.summary', $summary)->assertJsonCount(1, 'data.habits')
        ->assertJsonPath('data.habits.0.id', $weekly);
    $this->getJson('/api/v1/dashboard?period=weekly&completion=completed')->assertOk()
        ->assertJsonPath('data.summary', $summary)->assertJsonCount(0, 'data.habits');
    $this->getJson('/api/v1/habits?completion=completed&status=all')->assertOk()
        ->assertJsonCount(1, 'data')->assertJsonPath('data.0.id', $daily);
    $this->getJson('/api/v1/habits?completion=incomplete&status=all')->assertOk()
        ->assertJsonCount(2, 'data')->assertJsonPath('data.0.id', $weekly);
});

test('an empty dashboard produces a null mean and all reads remain owner scoped', function () {
    $other = Habit::factory()->create();

    $this->getJson('/api/v1/dashboard')->assertOk()->assertJsonPath('data.summary', [
        'active_habits' => 0, 'completed_habits' => 0, 'overall_progress' => null,
    ])->assertJsonCount(0, 'data.habits');

    foreach (['', '/progress', '/streaks', '/periods?from=2026-06-08&to=2026-06-08'] as $path) {
        $this->getJson("/api/v1/habits/{$other->id}{$path}")->assertNotFound();
    }
});

test('habit details report lifetime effort only in the current unit and activity retains original units', function () {
    $habit = createReadHabit($this, 'Reading');
    $this->patchJson("/api/v1/habits/{$habit}", ['version' => 1, 'unit' => 'minutes', 'allows_decimal' => true])->assertOk();
    $this->travelTo(CarbonImmutable::parse('2026-06-09T12:00:00Z'));
    recordReadActivity($this, $habit, '4', '2026-06-08T18:00:00Z');
    recordReadActivity($this, $habit, '2.5');

    $this->getJson("/api/v1/habits/{$habit}")->assertOk()
        ->assertJsonPath('data.habit.unit', 'minutes')
        ->assertJsonPath('data.lifetime_amount', '2.500')
        ->assertJsonPath('data.summary.progress.amount', '2.500');
    $this->getJson("/api/v1/habits/{$habit}/entries?sort=oldest")->assertOk()->assertJsonCount(2, 'data')
        ->assertJsonPath('data.0.unit', 'pages')->assertJsonPath('data.0.amount', '4.000')
        ->assertJsonPath('data.1.unit', 'minutes')->assertJsonPath('data.1.habit_name', 'Reading');
});

test('confirmed and provisional streaks are distinct and an archived habit keeps historical records', function () {
    $habit = createReadHabit($this, 'Reading');
    $this->travelTo(CarbonImmutable::parse('2026-06-09T12:00:00Z'));
    recordReadActivity($this, $habit, '10', '2026-06-08T18:00:00Z');
    recordReadActivity($this, $habit, '1');

    $this->getJson("/api/v1/habits/{$habit}/progress")->assertOk()->assertJsonPath('data.amount', '1.000')
        ->assertJsonPath('data.period.type', 'daily')->assertJsonPath('data.period.eligible', true);
    $this->getJson("/api/v1/habits/{$habit}/streaks")->assertOk()
        ->assertJsonPath('data.longest.daily', ['streak' => 2, 'perfect_streak' => 1, 'streak_provisional' => true, 'perfect_streak_provisional' => false])
        ->assertJsonPath('data.current.provisional', true)->assertJsonPath('data.longest.weekly', null);

    $this->postJson("/api/v1/habits/{$habit}/archive", ['version' => 2])->assertOk();
    $this->getJson("/api/v1/habits/{$habit}/progress")->assertOk()->assertJsonPath('data', null);
    $this->getJson("/api/v1/habits/{$habit}/streaks")->assertOk()->assertJsonPath('data.current', null)
        ->assertJsonPath('data.longest.daily', ['streak' => 1, 'perfect_streak' => 1, 'streak_provisional' => false, 'perfect_streak_provisional' => false]);
    $this->getJson("/api/v1/habits/{$habit}")->assertOk()->assertJsonPath('data.lifetime_amount', '11.000')
        ->assertJsonPath('data.summary.streaks', null)->assertJsonPath('data.summary.progress', null);
});

test('period history retains zero-entry periods, original bounds, and half-open date matching', function () {
    $habit = createReadHabit($this, 'Reading');
    $this->travelTo(CarbonImmutable::parse('2026-06-10T12:00:00Z'));
    recordReadActivity($this, $habit, '3', '2026-06-10T00:00:00Z');

    $this->getJson("/api/v1/habits/{$habit}/periods?from=2026-06-09&to=2026-06-10")->assertOk()
        ->assertJsonCount(2, 'data')
        ->assertJsonPath('data.0.starts_at', '2026-06-09T00:00:00.000000Z')
        ->assertJsonPath('data.0.amount', '0.000')->assertJsonPath('data.0.state', 'finished')
        ->assertJsonPath('data.1.amount', '3.000')->assertJsonPath('data.1.state', 'ongoing')
        ->assertJsonPath('data.1.ends_at', '2026-06-11T00:00:00.000000Z');
    $this->getJson("/api/v1/habits/{$habit}/periods?from=2026-06-20&to=2026-06-21")
        ->assertOk()->assertJsonCount(0, 'data');
    $this->getJson("/api/v1/habits/{$habit}/periods?from=2026-06-11&to=2026-06-10")
        ->assertUnprocessable()->assertJsonPath('error.code', 'INVALID_DATE_RANGE');
});

test('dashboard batches history and totals across habits instead of running one query per habit or period', function () {
    for ($i = 0; $i < 10; $i++) {
        $habitId = createReadHabit($this, "Habit {$i}");
        HabitEntry::factory()->create(['habit_id' => $habitId, 'performed_at' => CarbonImmutable::now('UTC'), 'amount' => '1']);
    }

    DB::enableQueryLog();
    DB::flushQueryLog();
    try {
        $this->getJson('/api/v1/dashboard')->assertOk()->assertJsonCount(10, 'data.habits');
        $sql = array_column(DB::getQueryLog(), 'query');
    } finally {
        DB::disableQueryLog();
        DB::flushQueryLog();
    }

    foreach (['from "habit_targets"', 'from "habit_status_histories"', 'from "user_timezone_histories"', 'FROM jsonb_to_recordset'] as $needle) {
        expect(count(array_filter($sql, fn (string $query) => str_contains($query, $needle))))->toBe(1);
    }
});
