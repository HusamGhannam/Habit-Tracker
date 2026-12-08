<?php

use App\Models\Habit;
use App\Models\HabitEntry;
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
        'name' => 'Book', 'unit' => 'pages', 'allows_decimal' => false, 'icon' => 'book', 'color' => '#447799',
        'target' => ['amount' => '10', 'period' => 'daily'],
    ], ['Idempotency-Key' => (string) Str::uuid()])->assertCreated()->json('data.id');
    $this->travelTo(CarbonImmutable::parse('2026-06-10T22:00:00Z'));
});

test('cursor pages use id as the tie-breaker in both directions without omissions or duplicates', function () {
    $entries = HabitEntry::factory()->count(3)->create(['habit_id' => $this->habitId, 'performed_at' => '2026-06-09T12:00:00.123456Z', 'amount' => '2']);
    $older = HabitEntry::factory()->create(['habit_id' => $this->habitId, 'performed_at' => '2026-06-09T12:00:00.123455Z', 'amount' => '2']);

    foreach (['newest' => [$entries[2]->id, $entries[1]->id, $entries[0]->id, $older->id],
        'oldest' => [$older->id, $entries[0]->id, $entries[1]->id, $entries[2]->id]] as $sort => $expected) {
        $url = '/api/v1/entries?'.http_build_query(['sort' => $sort, 'limit' => 2]);
        $first = $this->getJson($url)->assertOk()->assertJsonPath('meta.has_more', true)->assertJsonPath('meta.limit', 2);
        $second = $this->getJson($url.'&'.http_build_query(['cursor' => $first->json('meta.next_cursor')]))
            ->assertOk()->assertJsonPath('meta.has_more', false)->assertJsonPath('meta.next_cursor', null);
        expect([...array_column($first->json('data'), 'id'), ...array_column($second->json('data'), 'id')])->toBe($expected);
    }
});

test('cursors are authenticated and scoped to the owner, request collection and filters', function () {
    HabitEntry::factory()->count(2)->create(['habit_id' => $this->habitId, 'amount' => '2']);
    $path = "/api/v1/habits/{$this->habitId}/entries";
    $cursor = $this->getJson($path.'?limit=1')->assertOk()->json('meta.next_cursor');
    $query = http_build_query(['cursor' => $cursor]);

    $this->getJson("/api/v1/entries?habit_id={$this->habitId}&{$query}")->assertUnprocessable()->assertJsonPath('error.code', 'INVALID_CURSOR');
    $this->getJson($path.'?sort=oldest&'.$query)->assertUnprocessable();
    $this->getJson($path.'?include_archived=false&'.$query)->assertUnprocessable();
    $this->getJson($path.'?cursor='.rawurlencode('modified'.$cursor))->assertUnprocessable();

    $this->actingAs(User::factory()->create(), 'web');
    $this->getJson($path.'?'.$query)->assertNotFound();
    $this->getJson('/api/v1/entries?'.$query)->assertUnprocessable();
});

test('history includes archived habits by default and obeys ownership and the approved page size', function () {
    HabitEntry::factory()->count(21)->create(['habit_id' => $this->habitId, 'amount' => '2']);
    $this->postJson("/api/v1/habits/{$this->habitId}/archive", ['version' => 1])->assertOk();
    HabitEntry::factory()->create();

    $this->getJson('/api/v1/entries')->assertOk()->assertJsonCount(20, 'data')->assertJsonPath('meta.limit', 20)
        ->assertJsonPath('meta.has_more', true)->assertJsonPath('data.0.habit_id', $this->habitId);
    $this->getJson('/api/v1/entries?include_archived=false')->assertOk()->assertJsonCount(0, 'data');
    $this->getJson('/api/v1/entries?limit=101')->assertUnprocessable();
    $this->getJson("/api/v1/habits/{$this->habitId}/entries?habit_id={$this->habitId}")->assertUnprocessable();

    $foreign = Habit::factory()->create();
    $this->getJson('/api/v1/entries?habit_id='.$foreign->id)->assertNotFound();
});

test('local date filtering follows the applicable historical timezone rather than the current preference', function () {
    $switch = '2026-06-09T00:00:00Z';
    $this->owner->timezoneHistory()->firstOrFail()->forceFill(['effective_until' => CarbonImmutable::parse($switch)])->save();
    UserTimezoneHistory::factory()->for($this->owner)->create(['effective_from' => $switch, 'timezone' => 'Asia/Tokyo']);
    $series = [];
    foreach ([
        '2026-06-08T22:00:00Z', '2026-06-09T00:00:00Z', '2026-06-09T14:59:59.999999Z', '2026-06-09T15:00:00Z',
    ] as $time) {
        $series[] = HabitEntry::factory()->create(['habit_id' => $this->habitId, 'performed_at' => $time, 'amount' => '1'])->id;
    }

    $history = $this->getJson('/api/v1/entries?from=2026-06-09&to=2026-06-09&sort=oldest')->assertOk();
    expect(array_column($history->json('data'), 'id'))->toBe([$series[1], $series[2]]);
    $history = $this->getJson('/api/v1/entries?to=2026-06-08&sort=oldest')->assertOk();
    expect(array_column($history->json('data'), 'id'))->toBe([$series[0]]);
    $this->getJson('/api/v1/entries?from=2026-07-01')->assertOk()->assertJsonCount(0, 'data');
    $this->getJson('/api/v1/entries?from=2026-06-10&to=2026-06-08')
        ->assertUnprocessable()->assertJsonPath('error.code', 'INVALID_DATE_RANGE');
});

test('a repeated civil date can select two disjoint UTC ranges without duplicating history', function () {
    $this->travelTo(CarbonImmutable::parse('2026-10-26T12:00:00Z'));
    $this->owner->timezoneHistory()->firstOrFail()->forceFill(['timezone' => 'Test/Repeated_Date'])->save();

    $series = [];
    foreach (['2026-10-25T00:15:00Z', '2026-10-25T00:45:00Z', '2026-10-25T01:15:00Z'] as $time) {
        $series[] = HabitEntry::factory()->create(['habit_id' => $this->habitId, 'performed_at' => $time, 'amount' => '1'])->id;
    }

    $history = $this->getJson('/api/v1/entries?from=2026-10-25&to=2026-10-25&sort=oldest')->assertOk();
    expect(array_column($history->json('data'), 'id'))->toBe([$series[0], $series[2]]);

    $this->getJson("/api/v1/habits/{$this->habitId}/periods?from=2026-10-25&to=2026-10-25")
        ->assertOk()->assertJsonCount(1, 'data')
        ->assertJsonPath('data.0.starts_at', '2026-10-25T00:00:00.000000Z')
        ->assertJsonPath('data.0.ends_at', '2026-10-26T01:00:00.000000Z');
});
