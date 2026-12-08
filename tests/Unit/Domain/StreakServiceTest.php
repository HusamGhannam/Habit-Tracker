<?php

use App\Domain\Measurement\MeasurementRules;
use App\Domain\Periods\TargetInterval;
use App\Domain\Periods\TrackingFrequency;
use App\Domain\Progress\ProgressService;
use App\Domain\Streaks\Streaks;
use App\Domain\Streaks\StreakService;
use App\Domain\Streaks\StreakState;
use Tests\Support\PeriodFixture as Fixture;

function evaluateDomainStreaks(array $periods, array $totals): Streaks
{
    $progress = new ProgressService(new MeasurementRules);

    return (new StreakService)->evaluate(array_map($progress->evaluate(...), $periods, $totals));
}

test('ongoing zero activity preserves both existing streaks and marks them pending', function () {
    $periods = Fixture::periods('2026-06-08T00:00:00Z', '2026-06-10T12:00:00Z');
    $result = evaluateDomainStreaks($periods, ['10', '10', '0']);

    expect($result->participation->current->length)->toBe(2)
        ->and($result->perfect->current->length)->toBe(2)
        ->and($result->participation->current->state)->toBe(StreakState::Pending)
        ->and($result->perfect->current->state)->toBe(StreakState::Pending)
        ->and($result->participation->current->provisional)->toBeFalse()
        ->and($result->perfect->longestByFrequency['daily']->confirmedLength)->toBe(2);
});

test('participation and completion extend independently, with provisional records only above the confirmed longest', function () {
    $periods = Fixture::periods('2026-06-08T00:00:00Z', '2026-06-10T12:00:00Z');
    $partial = evaluateDomainStreaks($periods, ['10', '10', '4']);
    $achieved = evaluateDomainStreaks($periods, ['10', '10', '10']);

    expect($partial->participation->current->length)->toBe(3)
        ->and($partial->participation->current->state)->toBe(StreakState::Secured)
        ->and($partial->participation->current->provisional)->toBeTrue()
        ->and($partial->perfect->current->length)->toBe(2)
        ->and($partial->perfect->current->state)->toBe(StreakState::Pending)
        ->and($partial->participation->longestByFrequency['daily']->isProvisional())->toBeTrue()
        ->and($partial->perfect->longestByFrequency['daily']->isProvisional())->toBeFalse()
        ->and($achieved->perfect->current->length)->toBe(3)
        ->and($achieved->perfect->current->provisional)->toBeTrue()
        ->and($achieved->perfect->longestByFrequency['daily']->confirmedLength)->toBe(2)
        ->and($achieved->perfect->longestByFrequency['daily']->length)->toBe(3);
});

test('a later provisional tie does not replace a confirmed record', function () {
    $periods = Fixture::periods('2026-06-08T00:00:00Z', '2026-06-10T12:00:00Z');
    $result = evaluateDomainStreaks($periods, ['10', '0', '10']);

    expect($result->perfect->current->provisional)->toBeTrue()
        ->and($result->perfect->longestByFrequency['daily']->length)->toBe(1)
        ->and($result->perfect->longestByFrequency['daily']->isProvisional())->toBeFalse();
});

test('finishing a successful period confirms a provisional longest', function () {
    $start = '2026-06-08T00:00:00Z';
    $live = evaluateDomainStreaks(Fixture::periods($start, '2026-06-09T12:00:00Z'), ['10', '10']);
    $finished = evaluateDomainStreaks(Fixture::periods($start, '2026-06-10T00:00:00Z'), ['10', '10', '0']);

    expect($live->perfect->longestByFrequency['daily']->isProvisional())->toBeTrue()
        ->and($finished->perfect->longestByFrequency['daily']->confirmedLength)->toBe(2)
        ->and($finished->perfect->longestByFrequency['daily']->isProvisional())->toBeFalse()
        ->and($finished->perfect->current->length)->toBe(2);
});

test('correcting historical activity recomputes both current and longest streaks', function () {
    $periods = Fixture::periods('2026-06-08T00:00:00Z', '2026-06-11T12:00:00Z');
    $before = evaluateDomainStreaks($periods, ['10', '10', '10', '0']);
    $after = evaluateDomainStreaks($periods, ['10', '0', '10', '0']);

    expect($before->perfect->current->length)->toBe(3)
        ->and($before->perfect->longestByFrequency['daily']->length)->toBe(3)
        ->and($after->perfect->current->length)->toBe(1)
        ->and($after->perfect->longestByFrequency['daily']->length)->toBe(1)
        ->and($after->participation->longestByFrequency['daily']->length)->toBe(1);
});

test('a finished below-target period breaks perfect but preserves participation', function () {
    $periods = Fixture::periods('2026-06-08T00:00:00Z', '2026-06-10T00:00:00Z');
    $result = evaluateDomainStreaks(array_slice($periods, 0, 2), ['10', '1']);

    expect($result->participation->current->length)->toBe(2)
        ->and($result->perfect->current->length)->toBe(0)
        ->and($result->perfect->current->state)->toBe(StreakState::Broken);
});

test('a frequency reset applies even when the new period is ineligible', function () {
    $start = '2026-06-08T00:00:00Z';
    $switch = '2026-06-09T00:00:00Z';
    $periods = Fixture::periods($start, '2026-06-10T12:00:00Z', [
        Fixture::target($start, $switch),
        Fixture::target($switch, frequency: TrackingFrequency::Weekly),
    ]);
    $result = evaluateDomainStreaks($periods, ['10', '100']);

    expect($result->perfect->current->frequency)->toBe(TrackingFrequency::Weekly)
        ->and($result->perfect->current->length)->toBe(0)
        ->and($result->perfect->longestByFrequency['daily']->length)->toBe(1)
        ->and($result->perfect->longestByFrequency)->not->toHaveKey('weekly');
});

test('amount-only target changes preserve a sequence and unit changes restart it', function () {
    $start = '2026-06-08T00:00:00Z';
    $amountChange = '2026-06-09T00:00:00Z';
    $unitChange = '2026-06-10T00:00:00Z';
    $targets = [
        Fixture::target($start, $amountChange),
        Fixture::target($amountChange, $unitChange, amount: '20'),
        Fixture::target($unitChange, amount: '2', unit: 'hours'),
    ];
    $result = evaluateDomainStreaks(Fixture::periods($start, '2026-06-10T12:00:00Z', $targets), ['10', '20', '2']);

    expect($result->perfect->current->length)->toBe(1)
        ->and($result->perfect->current->provisional)->toBeTrue()
        ->and($result->perfect->longestByFrequency['daily']->confirmedLength)->toBe(2);
});

test('a same-unit precision change preserves both sequences', function () {
    $start = '2026-06-08T00:00:00Z';
    $switch = '2026-06-09T00:00:00Z';
    $periods = Fixture::periods($start, '2026-06-09T12:00:00Z', [
        new TargetInterval(Fixture::utc($start), Fixture::utc($switch), TrackingFrequency::Daily, '10', 'cups', false),
        new TargetInterval(Fixture::utc($switch), null, TrackingFrequency::Daily, '10.5', 'cups', true),
    ]);
    $result = evaluateDomainStreaks($periods, ['10', '10.5']);

    expect($result->perfect->current->length)->toBe(2);
});

test('archives have no live current streak and restoration discards the old sequence before a partial', function () {
    $start = '2026-06-08T00:00:00Z';
    $archivedAt = '2026-06-09T12:00:00Z';
    $restoredAt = '2026-06-10T12:00:00Z';
    $archived = evaluateDomainStreaks(Fixture::periods($start, '2026-06-09T18:00:00Z', events: [
        Fixture::event($start),
        Fixture::event($archivedAt, false),
    ]), ['10', '10', '0']);
    $restored = evaluateDomainStreaks(Fixture::periods($start, '2026-06-10T18:00:00Z', events: [
        Fixture::event($start),
        Fixture::event($archivedAt, false),
        Fixture::event($restoredAt),
    ]), ['10', '10', '0', '0', '10']);

    expect($archived->participation->current)->toBeNull()
        ->and($archived->perfect->current)->toBeNull()
        ->and($archived->perfect->longestByFrequency['daily']->length)->toBe(1)
        ->and($restored->perfect->current->length)->toBe(0)
        ->and($restored->perfect->longestByFrequency['daily']->length)->toBe(1);
});

test('an ineligible timezone fragment is skipped without interrupting either streak', function () {
    $start = '2026-06-08T00:00:00Z';
    $switch = '2026-06-10T00:00:00Z';
    $periods = Fixture::periods($start, '2026-06-11T18:00:00Z', zones: [
        Fixture::zone($start, $switch),
        Fixture::zone($switch, offset: 9 * 3600, name: 'Asia/Tokyo'),
    ]);
    $result = evaluateDomainStreaks($periods, ['10', '10', '0', '10', '0']);

    expect($result->participation->current->length)->toBe(3)
        ->and($result->perfect->current->length)->toBe(3)
        ->and($result->perfect->current->state)->toBe(StreakState::Pending);
});
