<?php

use App\Models\Habit;
use App\Models\HabitEntry;
use App\Models\HabitStatusHistory;
use App\Models\HabitTarget;
use App\Models\User;
use App\Models\UserTimezoneHistory;
use Carbon\CarbonImmutable;
use Illuminate\Foundation\Testing\DatabaseTransactions;
use Illuminate\Support\Facades\DB;
use Tests\Support\UsesTimezoneArchive;

uses(DatabaseTransactions::class, UsesTimezoneArchive::class);

beforeEach(function () {
    config(['sanctum.stateful' => ['localhost']]);
    $this->withHeaders(['Origin' => 'http://localhost']);
    $this->travelTo(CarbonImmutable::parse('2026-07-06T00:00:00Z'));
    $this->owner = User::factory()->create();
    UserTimezoneHistory::factory()->for($this->owner)->create(['effective_from' => '2024-01-01T00:00:00Z']);
    $this->actingAs($this->owner, 'web');
});

function analyticsHabit(User $owner, string $start, string $frequency = 'daily'): Habit
{
    $habit = Habit::factory()->for($owner)->create(['start_at' => $start]);
    HabitTarget::factory()->for($habit)->create(['effective_from' => $start, 'period' => $frequency, 'target_amount' => '10']);
    HabitStatusHistory::factory()->for($habit)->create(['effective_at' => $start]);

    return $habit;
}

function analyticsEntry(Habit $habit, string $time, string $amount = '10'): HabitEntry
{
    return HabitEntry::factory()->for($habit)->create(['performed_at' => $time, 'amount' => $amount]);
}

test('individual rates distinguish participation, completion, and normalized progress', function () {
    $habit = analyticsHabit($this->owner, '2026-06-29T00:00:00Z');
    foreach (['20', '10', '10', '5', '5', '5'] as $index => $amount) {
        analyticsEntry($habit, CarbonImmutable::parse('2026-06-29T12:00:00Z')->addDays($index)->toISOString(), $amount);
    }
    analyticsEntry($habit, '2026-07-06T00:00:00Z', '1');

    $expected = [
        'habit_id' => $habit->id, 'unit' => 'minutes', 'total_amount' => '56.000', 'total_entries' => 7,
        'eligible_periods' => 7, 'participated_periods' => 6, 'completed_periods' => 3,
        'participation_rate' => 85.7143, 'completion_rate' => 42.8571, 'average_normalized_progress' => 64.2857,
    ];
    $this->getJson("/api/v1/analytics/habits/{$habit->id}")->assertOk()
        ->assertExactJson(['data' => $expected, 'meta' => [
            'calculated_at' => '2026-07-06T00:00:00.000000Z', 'timezone' => 'UTC', 'from' => '2026-06-07', 'to' => '2026-07-06',
            'weighting' => 'equal_per_habit', 'finished_periods_only' => true,
        ]]);
    $this->getJson('/api/v1/analytics/habits')->assertOk()->assertJsonPath('data.0', $expected);
});

test('overall weighting uses each habit independently and ignores habits without eligible periods', function () {
    $daily = analyticsHabit($this->owner, '2026-06-26T00:00:00Z');
    $weeklyA = analyticsHabit($this->owner, '2026-06-08T00:00:00Z', 'weekly');
    $weeklyB = analyticsHabit($this->owner, '2026-06-22T00:00:00Z', 'weekly');
    $partial = analyticsHabit($this->owner, '2026-07-05T12:00:00Z', 'monthly');
    for ($index = 0; $index < 9; $index++) {
        analyticsEntry($daily, CarbonImmutable::parse('2026-06-26T12:00:00Z')->addDays($index)->toISOString());
    }
    analyticsEntry($weeklyA, '2026-06-08T18:00:00Z');
    analyticsEntry($weeklyB, '2026-06-22T18:00:00Z');
    analyticsEntry($partial, '2026-07-05T18:00:00Z', '3');
    analyticsEntry(analyticsHabit(User::factory()->create(), '2026-06-08T00:00:00Z'), '2026-06-12T18:00:00Z');

    $this->getJson('/api/v1/analytics/overview?range=all_time')->assertOk()->assertJsonPath('data', [
        'participation_rate' => 55, 'completion_rate' => 55, 'average_normalized_progress' => 55,
        'total_entries' => 12, 'targets_achieved' => 11, 'habits_analyzed' => 4, 'habits_with_sufficient_data' => 3,
    ]);
    $this->getJson('/api/v1/analytics/overview?habit_id='.$partial->id)->assertOk()
        ->assertJsonPath('data.total_entries', 1)->assertJsonPath('data.completion_rate', null);
    $this->getJson('/api/v1/analytics/behavior')->assertOk()->assertJsonPath('data.unit', null)
        ->assertJsonPath('data.time_of_day.18', ['label' => '18:00', 'entry_count' => 3, 'amount' => null]);
});

test('intersecting weekly periods are excluded from rates and assigned once to their final day in trends', function () {
    $habit = analyticsHabit($this->owner, '2026-06-22T00:00:00Z', 'weekly');
    analyticsEntry($habit, '2026-06-23T01:00:00Z', '20');
    analyticsEntry($habit, '2026-07-01T01:00:00Z', '5');
    $partial = 'range=custom&from=2026-06-23&to=2026-07-01';

    $this->getJson('/api/v1/analytics/overview?'.$partial)->assertOk()->assertJsonPath('data.total_entries', 2)
        ->assertJsonPath('data.targets_achieved', 0)->assertJsonPath('data.participation_rate', null)
        ->assertJsonPath('data.completion_rate', null)->assertJsonPath('data.average_normalized_progress', null);

    $full = 'range=custom&from=2026-06-22&to=2026-07-05';
    $trend = $this->getJson('/api/v1/analytics/trends?'.$full)->assertOk()->assertJsonCount(14, 'data')
        ->assertJsonPath('data.1.total_entries', 1)->assertJsonPath('data.1.completion_rate', null)
        ->assertJsonPath('data.6.from', '2026-06-28')->assertJsonPath('data.6.completion_rate', 100)
        ->assertJsonPath('data.6.total_entries', 0)->assertJsonPath('data.13.from', '2026-07-05')
        ->assertJsonPath('data.13.completion_rate', 0)->assertJsonPath('data.13.average_normalized_progress', 50);
    expect(array_values(array_filter(array_column($trend->json('data'), 'completion_rate'), fn ($rate) => $rate !== null)))->toBe([100, 0]);

    $this->getJson('/api/v1/analytics/trends?'.$full.'&bucket=month')->assertOk()->assertJsonCount(2, 'data')
        ->assertJsonPath('data.0.from', '2026-06-22')->assertJsonPath('data.0.to', '2026-06-30')
        ->assertJsonPath('data.0.total_amount', '20.000')->assertJsonPath('data.1.to', '2026-07-05');
    $this->getJson('/api/v1/analytics/trends?'.$partial.'&bucket=week')->assertOk()->assertJsonCount(2, 'data')
        ->assertJsonPath('data.0.from', '2026-06-23')->assertJsonPath('data.0.to', '2026-06-28')
        ->assertJsonPath('data.1.from', '2026-06-29')->assertJsonPath('data.1.total_amount', '5.000');
    $this->getJson('/api/v1/analytics/habits/'.$habit->id.'?'.$full)->assertOk()->assertJsonPath('data.average_normalized_progress', 75);
});

test('heatmaps show historical daily counts and capped period cells with independent eligibility', function () {
    $habit = analyticsHabit($this->owner, '2026-07-03T12:00:00Z');
    analyticsEntry($habit, '2026-07-03T13:00:00Z', '20');
    analyticsEntry($habit, '2026-07-06T00:00:00Z', '2');
    $dates = 'range=custom&from=2026-07-03&to=2026-07-06';

    $this->getJson('/api/v1/analytics/heatmap?'.$dates)->assertOk()->assertJsonPath('data', [
        ['date' => '2026-07-03', 'entry_count' => 1], ['date' => '2026-07-04', 'entry_count' => 0],
        ['date' => '2026-07-05', 'entry_count' => 0], ['date' => '2026-07-06', 'entry_count' => 1],
    ]);
    $this->getJson('/api/v1/analytics/heatmap?'.$dates.'&mode=performance&habit_id='.$habit->id)->assertOk()
        ->assertJsonCount(4, 'data')->assertJsonPath('data.0', [
            'period' => 'daily', 'starts_at' => '2026-07-03T12:00:00.000000Z', 'ends_at' => '2026-07-04T00:00:00.000000Z',
            'percentage' => 100, 'eligible' => false, 'state' => 'finished',
        ])->assertJsonPath('data.1.eligible', true)->assertJsonPath('data.1.percentage', 0)
        ->assertJsonPath('data.3.state', 'ongoing')->assertJsonPath('data.3.percentage', 20);
    $this->getJson('/api/v1/analytics/heatmap?mode=performance')->assertUnprocessable();
});

test('time and weekday bins use the archived zone at performance and preserve single-habit compatible sums', function () {
    $habit = analyticsHabit($this->owner, '2026-06-08T00:00:00Z');
    $this->owner->timezoneHistory()->update(['effective_until' => '2026-06-09T00:00:00Z']);
    UserTimezoneHistory::factory()->for($this->owner)->create(['timezone' => 'Asia/Tokyo', 'effective_from' => '2026-06-09T00:00:00Z']);
    $habit->targets()->update(['unit' => 'pages', 'effective_until' => '2026-06-09T00:00:00Z']);
    HabitTarget::factory()->for($habit)->create(['target_amount' => '10', 'effective_from' => '2026-06-09T00:00:00Z']);
    analyticsEntry($habit, '2026-06-08T23:15:00Z', '4');
    analyticsEntry($habit, '2026-06-09T23:15:00Z', '2.125');
    analyticsEntry($habit, '2026-06-09T23:15:00Z', '0.125');

    $this->getJson('/api/v1/analytics/behavior')->assertOk()->assertJsonCount(24, 'data.time_of_day')->assertJsonCount(7, 'data.day_of_week')
        ->assertJsonPath('data.unit', 'minutes')->assertJsonPath('data.time_of_day.23', ['label' => '23:00', 'entry_count' => 1, 'amount' => '0.000'])
        ->assertJsonPath('data.time_of_day.8', ['label' => '08:00', 'entry_count' => 2, 'amount' => '2.250'])
        ->assertJsonPath('data.day_of_week.0', ['label' => 'Monday', 'entry_count' => 1, 'amount' => '0.000'])
        ->assertJsonPath('data.day_of_week.2', ['label' => 'Wednesday', 'entry_count' => 2, 'amount' => '2.250']);
    $this->getJson('/api/v1/analytics/habits/'.$habit->id)->assertOk()->assertJsonPath('data.total_amount', '2.250')
        ->assertJsonPath('data.total_entries', 3);
});

test('repeated dates count disjoint UTC entry segments and exclude periods spanning the gap', function () {
    $this->travelTo(CarbonImmutable::parse('2026-10-26T12:00:00Z'));
    $this->owner->timezoneHistory()->update(['timezone' => 'Test/Repeated_Date']);
    $habit = analyticsHabit($this->owner, '2026-10-24T00:00:00Z');
    foreach (['2026-10-25T00:15:00Z', '2026-10-25T00:45:00Z', '2026-10-25T01:15:00Z'] as $time) {
        analyticsEntry($habit, $time, '5');
    }
    $date = 'range=custom&from=2026-10-25&to=2026-10-25';
    $this->getJson('/api/v1/analytics/heatmap?'.$date)->assertOk()
        ->assertJsonPath('data', [['date' => '2026-10-25', 'entry_count' => 2]]);
    $this->getJson('/api/v1/analytics/overview?'.$date)->assertOk()->assertJsonPath('data.total_entries', 2)
        ->assertJsonPath('data.completion_rate', null)->assertJsonPath('data.targets_achieved', 0);
    $this->getJson('/api/v1/analytics/overview?range=all_time')->assertOk()->assertJsonPath('data.total_entries', 3)
        ->assertJsonPath('data.targets_achieved', 1);
});

test('previous range comparisons use percentage points and show nulls when no prior data is available', function () {
    $habit = analyticsHabit($this->owner, '2026-07-04T00:00:00Z');
    analyticsEntry($habit, '2026-07-04T12:00:00Z', '8');
    analyticsEntry($habit, '2026-07-05T12:00:00Z', '9.2');
    $this->getJson('/api/v1/analytics/comparison?range=custom&from=2026-07-05&to=2026-07-05')->assertOk()
        ->assertJsonPath('data.average_normalized_progress', ['current' => 92, 'previous' => 80, 'change_percentage_points' => 12])
        ->assertJsonPath('data.total_entries', ['current' => 1, 'previous' => 1, 'change' => 0]);
    foreach (['range=all_time', 'range=custom&from=2026-07-04&to=2026-07-04'] as $query) {
        $this->getJson('/api/v1/analytics/comparison?'.$query)->assertOk()
            ->assertJsonPath('data.total_entries.previous', null)->assertJsonPath('data.total_entries.change', null)
            ->assertJsonPath('data.participation_rate.previous', null)->assertJsonPath('data.participation_rate.change_percentage_points', null);
    }
});

test('an unfinished calendar month compares against the same elapsed local portion of the prior month', function () {
    $this->travelTo(CarbonImmutable::parse('2026-06-15T12:00:00Z'));
    $habit = analyticsHabit($this->owner, '2026-05-01T00:00:00Z');
    foreach (['2026-05-14T12:00:00Z', '2026-05-15T12:00:00Z', '2026-05-15T12:00:00.000001Z', '2026-06-15T12:00:00Z'] as $time) {
        analyticsEntry($habit, $time);
    }
    $this->getJson('/api/v1/analytics/comparison?range=this_month')->assertOk()
        ->assertJsonPath('data.total_entries', ['current' => 1, 'previous' => 2, 'change' => -1])
        ->assertJsonPath('data.completion_rate', ['current' => 0, 'previous' => 7.1429, 'change_percentage_points' => -7.1429]);
});

test('analytics recompute after changing and deleting an entry, using the target in effect for its period', function () {
    $habit = analyticsHabit($this->owner, '2026-07-03T00:00:00Z');
    $habit->targets()->update(['effective_until' => '2026-07-04T00:00:00Z']);
    HabitTarget::factory()->for($habit)->create(['target_amount' => '20', 'effective_from' => '2026-07-04T00:00:00Z']);
    analyticsEntry($habit, '2026-07-03T12:00:00Z');
    $entry = analyticsEntry($habit, '2026-07-04T12:00:00Z');
    $path = '/api/v1/analytics/habits/'.$habit->id;
    $this->getJson($path)->assertOk()->assertJsonPath('data.completed_periods', 1);
    $this->patchJson('/api/v1/entries/'.$entry->id, ['version' => 1, 'amount' => '21'])->assertOk();
    $this->getJson($path)->assertOk()->assertJsonPath('data.completed_periods', 2);
    $etag = $this->getJson('/api/v1/entries/'.$entry->id)->assertOk()->headers->get('ETag');
    $this->deleteJson('/api/v1/entries/'.$entry->id, [], ['If-Match' => $etag])->assertOk();
    $this->getJson($path)->assertOk()->assertJsonPath('data.completed_periods', 1)->assertJsonPath('data.total_entries', 1);
});

test('analytics apply owner and archive filters to entries, habits, and both heatmap modes', function () {
    $habit = analyticsHabit($this->owner, '2026-07-03T00:00:00Z');
    analyticsEntry($habit, '2026-07-03T18:00:00Z');
    $this->postJson('/api/v1/habits/'.$habit->id.'/archive', ['version' => 1])->assertOk();
    $foreign = analyticsHabit(User::factory()->create(), '2026-07-03T00:00:00Z');
    analyticsEntry($foreign, '2026-07-03T18:00:00Z');

    $this->getJson('/api/v1/analytics/overview')->assertOk()->assertJsonPath('data.total_entries', 1)
        ->assertJsonPath('data.targets_achieved', 1);
    $this->getJson('/api/v1/analytics/overview?include_archived=false')->assertOk()->assertJsonPath('data.total_entries', 0)
        ->assertJsonPath('data.habits_analyzed', 0)->assertJsonPath('data.participation_rate', null);
    foreach (['overview', 'habits', 'trends', 'heatmap', 'behavior', 'comparison'] as $view) {
        $this->getJson('/api/v1/analytics/'.$view.'?habit_id='.$foreign->id)->assertNotFound();
    }
    $this->getJson('/api/v1/analytics/habits/'.$foreign->id)->assertNotFound();
    $this->getJson('/api/v1/analytics/heatmap?mode=performance&habit_id='.$foreign->id)->assertNotFound();
    $this->app['auth']->guard('web')->logout();
    $this->getJson('/api/v1/analytics/overview')->assertUnauthorized();
});

test('validation and chart bounds leave all-time aggregate reads available', function () {
    $habit = analyticsHabit($this->owner, '2024-01-01T00:00:00Z');
    foreach (['range=custom', 'from=2026-01-01', 'range=custom&from=2026-02-30&to=2026-03-01', 'range=custom&from=2026-03-01&to=2026-02-01', 'habit_id=0'] as $query) {
        $this->getJson('/api/v1/analytics/overview?'.$query)->assertUnprocessable();
    }
    $this->getJson('/api/v1/analytics/trends?bucket=hour')->assertUnprocessable();
    $this->getJson('/api/v1/analytics/overview?range=all_time')->assertOk();
    $this->getJson('/api/v1/analytics/heatmap?range=all_time')->assertUnprocessable()->assertJsonPath('error.code', 'INVALID_DATE_RANGE');
    $this->getJson('/api/v1/analytics/heatmap?range=all_time&mode=performance&habit_id='.$habit->id)->assertUnprocessable();
    $this->getJson('/api/v1/analytics/trends?range=all_time')->assertUnprocessable();
    $this->getJson('/api/v1/analytics/trends?range=all_time&bucket=month')->assertOk()->assertJsonCount(31, 'data');
    $this->getJson('/api/v1/analytics/heatmap?range=custom&from=2024-01-01&to=2024-12-31')->assertOk()->assertJsonCount(366, 'data');
});

test('the seven analytics routes share a per-user request budget', function () {
    for ($index = 0; $index < 30; $index++) {
        $path = $index % 2 === 0 ? 'overview' : 'behavior';
        $this->getJson('/api/v1/analytics/'.$path)->assertOk();
    }
    $this->getJson('/api/v1/analytics/comparison')->assertStatus(429)->assertJsonPath('error.code', 'RATE_LIMIT_EXCEEDED')
        ->assertHeader('Retry-After');
    $this->actingAs(User::factory()->create(), 'web');
    UserTimezoneHistory::factory()->for(auth()->user())->create();
    $this->getJson('/api/v1/analytics/comparison')->assertOk();
});

test('analytics batch PostgreSQL reads across mixed-frequency habits and periods', function () {
    foreach (range(1, 20) as $index) {
        $habit = analyticsHabit($this->owner, '2026-04-06T00:00:00Z', $index <= 12 ? 'daily' : 'weekly');
        HabitEntry::factory()->count(30)->for($habit)->sequence(fn ($sequence) => [
            'performed_at' => CarbonImmutable::parse('2026-04-06T12:00:00Z')->addDays($sequence->index * 3),
        ])->create();
    }

    DB::enableQueryLog();
    $this->getJson('/api/v1/analytics/overview?range=last_90_days')->assertOk()
        ->assertJsonPath('data.habits_analyzed', 20)->assertJsonPath('data.total_entries', 580);
    $queries = DB::getQueryLog();
    DB::disableQueryLog();

    expect(count($queries))->toBeLessThanOrEqual(11);
});
