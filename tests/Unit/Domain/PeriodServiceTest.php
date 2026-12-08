<?php

use App\Domain\Periods\CivilTimezoneRules;
use App\Domain\Periods\IneligibilityReason;
use App\Domain\Periods\PeriodBounds;
use App\Domain\Periods\PeriodState;
use App\Domain\Periods\TrackingFrequency;
use Tests\Support\PeriodFixture as Fixture;

test('initial partial periods keep natural bounds but are ineligible', function (TrackingFrequency $frequency, string $from, string $until) {
    $start = '2026-06-10T12:00:00Z';
    [$period] = Fixture::periods($start, '2026-06-10T18:00:00Z', [Fixture::target($start, frequency: $frequency)]);

    expect($period->naturalBounds->from->toIso8601String())->toBe($from)
        ->and($period->bounds->from->toIso8601String())->toBe('2026-06-10T12:00:00+00:00')
        ->and($period->bounds->until->toIso8601String())->toBe($until)
        ->and($period->ineligibilityReasons)->toBe([IneligibilityReason::InitialPartial])
        ->and($period->state)->toBe(PeriodState::Ongoing);
})->with([
    [TrackingFrequency::Daily, '2026-06-10T00:00:00+00:00', '2026-06-11T00:00:00+00:00'],
    [TrackingFrequency::Weekly, '2026-06-08T00:00:00+00:00', '2026-06-15T00:00:00+00:00'],
    [TrackingFrequency::Monthly, '2026-06-01T00:00:00+00:00', '2026-07-01T00:00:00+00:00'],
]);

test('an exact boundary start is eligible and a narrower report range leaves the segment intact', function () {
    $range = new PeriodBounds(Fixture::utc('2026-06-10T16:00:00Z'), Fixture::utc('2026-06-10T18:00:00Z'));
    [$period] = Fixture::periods('2026-06-10T00:00:00Z', '2026-06-11T01:00:00Z', range: $range);

    expect($period->isEligible())->toBeTrue()
        ->and($period->state)->toBe(PeriodState::Finished)
        ->and($period->bounds->from->toIso8601String())->toBe('2026-06-10T00:00:00+00:00')
        ->and($period->bounds->until->toIso8601String())->toBe('2026-06-11T00:00:00+00:00');
});

test('a Tuesday daily to weekly change resets before skipping the partial destination week', function () {
    $start = '2026-06-08T00:00:00Z';
    $change = '2026-06-09T00:00:00Z';
    $periods = Fixture::periods($start, '2026-06-16T00:00:00Z', [
        Fixture::target($start, $change, amount: '2'),
        Fixture::target($change, frequency: TrackingFrequency::Weekly, amount: '9'),
    ]);

    expect($periods)->toHaveCount(3)
        ->and($periods[0]->isEligible())->toBeTrue()
        ->and($periods[0]->target->amount)->toBe('2')
        ->and($periods[1]->target->amount)->toBe('9')
        ->and($periods[1]->startsSequence)->toBeTrue()
        ->and($periods[1]->ineligibilityReasons)->toBe([IneligibilityReason::TargetTransition])
        ->and($periods[1]->bounds->from->equalTo($periods[0]->bounds->until))->toBeTrue()
        ->and($periods[2]->isEligible())->toBeTrue()
        ->and($periods[2]->startsSequence)->toBeFalse();
});

test('archive and restore split periods at the event and mark only restoration as a new sequence', function () {
    $start = '2026-06-08T00:00:00Z';
    $periods = Fixture::periods($start, '2026-06-12T12:00:00Z', events: [
        Fixture::event($start),
        Fixture::event('2026-06-09T12:00:00Z', false),
        Fixture::event('2026-06-11T12:00:00Z'),
    ]);

    expect($periods)->toHaveCount(7)
        ->and($periods[1]->ineligibilityReasons)->toBe([IneligibilityReason::ArchivalInterruption])
        ->and($periods[2]->ineligibilityReasons)->toBe([IneligibilityReason::Archived])
        ->and($periods[3]->ineligibilityReasons)->toBe([IneligibilityReason::Archived])
        ->and($periods[4]->ineligibilityReasons)->toBe([IneligibilityReason::Archived])
        ->and($periods[5]->ineligibilityReasons)->toBe([IneligibilityReason::RestorationPartial])
        ->and($periods[5]->startsSequence)->toBeTrue()
        ->and($periods[6]->isEligible())->toBeTrue();
});

test('east and west timezone switches keep UTC intervals contiguous and never reset a streak', function (int $offset, string $end) {
    $start = '2026-06-08T00:00:00Z';
    $switch = '2026-06-10T00:00:00Z';
    $periods = Fixture::periods($start, '2026-06-11T18:00:00Z', zones: [
        Fixture::zone($start, $switch),
        Fixture::zone($switch, offset: $offset, name: 'New/Zone'),
    ]);

    foreach (array_slice($periods, 1) as $index => $period) {
        expect($period->bounds->from->equalTo($periods[$index]->bounds->until))->toBeTrue()
            ->and($period->startsSequence)->toBeFalse();
    }
    expect($periods[1]->isEligible())->toBeTrue()
        ->and($periods[2]->ineligibilityReasons)->toBe([IneligibilityReason::TimezoneTransition])
        ->and($periods[2]->bounds->until->toIso8601String())->toBe($end)
        ->and($periods[3]->isEligible())->toBeTrue();
})->with([
    'east' => [9 * 3600, '2026-06-10T15:00:00+00:00'],
    'west' => [-4 * 3600, '2026-06-10T04:00:00+00:00'],
]);

test('a repeated civil date does not create a second boundary after the earlier midnight', function () {
    $transition = Fixture::utc('2026-10-25T00:30:00Z')->getTimestamp();
    $rules = new CivilTimezoneRules(0, [$transition => -3600]);

    $bounds = $rules->bounds(Fixture::utc('2026-10-25T00:45:00Z'));
    expect($bounds->from->toIso8601String())->toBe('2026-10-25T00:00:00+00:00')
        ->and($bounds->until->toIso8601String())->toBe('2026-10-26T01:00:00+00:00');
});

test('missing history and noncontiguous intervals fail closed', function () {
    $start = '2026-06-08T00:00:00Z';
    expect(fn () => Fixture::periods($start, '2026-06-10T00:00:00Z', zones: []))
        ->toThrow(InvalidArgumentException::class, 'does not cover');
    expect(fn () => Fixture::periods($start, '2026-06-15T00:00:00Z', [
        Fixture::target($start, '2026-06-10T00:00:00Z'),
        Fixture::target('2026-06-11T00:00:00Z'),
    ]))->toThrow(InvalidArgumentException::class, 'nonempty and contiguous');
});

test('a midweek timezone change interrupts both fragments before the next complete Monday week', function () {
    $start = '2026-06-08T00:00:00Z';
    $switch = '2026-06-10T00:00:00Z';
    $periods = Fixture::periods($start, '2026-06-16T12:00:00Z', [
        Fixture::target($start, frequency: TrackingFrequency::Weekly),
    ], [
        Fixture::zone($start, $switch),
        Fixture::zone($switch, offset: 9 * 3600, name: 'Asia/Tokyo'),
    ]);

    expect($periods)->toHaveCount(3)
        ->and($periods[0]->ineligibilityReasons)->toBe([IneligibilityReason::TimezoneTransition])
        ->and($periods[1]->ineligibilityReasons)->toBe([IneligibilityReason::TimezoneTransition])
        ->and($periods[1]->bounds->from->equalTo($periods[0]->bounds->until))->toBeTrue()
        ->and($periods[1]->bounds->until->toIso8601String())->toBe('2026-06-14T15:00:00+00:00')
        ->and($periods[2]->isEligible())->toBeTrue()
        ->and($periods[2]->startsSequence)->toBeFalse();
});
