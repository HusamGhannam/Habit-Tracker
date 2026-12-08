<?php

use App\Domain\Measurement\MeasurementRules;
use App\Domain\Periods\TrackingFrequency;
use App\Domain\Progress\ProgressService;
use App\Domain\Progress\ProgressStatus;
use Brick\Math\BigRational;
use Brick\Math\RoundingMode;
use Tests\Support\PeriodFixture as Fixture;

test('progress derives exact statuses, remaining effort and capped normalization', function (string $total, ProgressStatus $status, string $remaining, int $percentage, int $normalized) {
    [$period] = Fixture::periods('2026-06-08T00:00:00Z', '2026-06-08T12:00:00Z');
    $progress = (new ProgressService(new MeasurementRules))->evaluate($period, $total);

    expect($progress->status)->toBe($status)
        ->and((string) $progress->remaining)->toBe($remaining)
        ->and($progress->percentage->isEqualTo($percentage))->toBeTrue()
        ->and($progress->normalizedPercentage->isEqualTo($normalized))->toBeTrue();
})->with([
    ['0', ProgressStatus::NotStarted, '10.000', 0, 0],
    ['2', ProgressStatus::InProgress, '8.000', 20, 20],
    ['10', ProgressStatus::Completed, '0.000', 100, 100],
    ['12', ProgressStatus::Exceeded, '0.000', 120, 100],
]);

test('recurring percentages and totals beyond machine integers stay exact', function () {
    $start = '2026-06-08T00:00:00Z';
    [$period] = Fixture::periods($start, '2026-06-08T12:00:00Z', [Fixture::target($start, amount: '3')]);
    $service = new ProgressService(new MeasurementRules);
    $oneThird = $service->evaluate($period, '1');
    $huge = $service->evaluate($period, '999999999999999999999999.999');

    expect($oneThird->percentage->isEqualTo(BigRational::of('100/3')))->toBeTrue()
        ->and((string) $huge->amount)->toBe('999999999999999999999999.999')
        ->and($huge->status)->toBe(ProgressStatus::Exceeded)
        ->and($huge->normalizedPercentage->isEqualTo(100))->toBeTrue();
});

test('activity sums exactly, preserves zero-entry periods and excludes future activity', function () {
    $start = '2026-06-08T00:00:00Z';
    $at = '2026-06-10T00:00:00Z';
    $periods = Fixture::periods($start, $at, [Fixture::target($start, amount: '0.3')]);
    $service = new ProgressService(new MeasurementRules);

    $progress = iterator_to_array($service->evaluatePeriods($periods, [
        Fixture::activity('2026-06-07T23:59:59Z', '9'),
        Fixture::activity('2026-06-08T00:00:00Z', '0.1'),
        Fixture::activity('2026-06-08T00:00:00Z', '0.2'),
        Fixture::activity('2026-06-10T00:00:00Z', '0.1'),
        Fixture::activity('2026-06-10T00:00:00.000001Z', '0.2'),
    ], Fixture::utc($at)));

    expect(array_map(fn ($result) => (string) $result->amount, $progress))->toBe(['0.300', '0.000', '0.100'])
        ->and($progress[0]->status)->toBe(ProgressStatus::Completed);
});

test('activity at a target transition belongs only to the succeeding period segment', function () {
    $start = '2026-06-08T00:00:00Z';
    $cutover = '2026-06-09T00:00:00Z';
    $at = '2026-06-10T00:00:00Z';
    $periods = Fixture::periods($start, $at, [
        Fixture::target($start, $cutover, amount: '10'),
        Fixture::target($cutover, frequency: TrackingFrequency::Weekly, amount: '100'),
    ]);
    $service = new ProgressService(new MeasurementRules);

    $progress = iterator_to_array($service->evaluatePeriods($periods, [
        Fixture::activity('2026-06-08T23:59:59.999999Z', '2'),
        Fixture::activity($cutover, '3'),
    ], Fixture::utc($at)));

    expect(array_map(fn ($result) => (string) $result->amount, $progress))->toBe(['2.000', '3.000'])
        ->and($progress[1]->period->isEligible())->toBeFalse();
});

test('a completed initial partial period displays progress without being eligible', function () {
    $start = '2026-06-08T09:00:00Z';
    [$period] = Fixture::periods($start, '2026-06-09T00:00:00Z');

    $progress = (new ProgressService(new MeasurementRules))->evaluate($period, '12');

    expect($progress->status)->toBe(ProgressStatus::Exceeded)
        ->and($period->isEligible())->toBeFalse();
});

test('a rounded display percentage can never mark a below-target total completed', function () {
    $start = '2026-06-08T00:00:00Z';
    [$period] = Fixture::periods($start, '2026-06-08T12:00:00Z', [Fixture::target($start, amount: '999999999.999')]);
    $result = (new ProgressService(new MeasurementRules))->evaluate($period, '999999999.998');

    expect($result->status)->toBe(ProgressStatus::InProgress)
        ->and($result->achieved())->toBeFalse()
        ->and($result->percentage->isLessThan(100))->toBeTrue()
        ->and((string) $result->percentage->toScale(2, RoundingMode::HalfUp))->toBe('100.00');
});
