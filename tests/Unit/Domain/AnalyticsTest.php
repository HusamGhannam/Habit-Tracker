<?php

use App\Domain\Analytics\AnalyticsRange;
use App\Domain\Analytics\PeriodMetrics;
use App\Domain\Measurement\MeasurementRules;
use App\Domain\Periods\LocalDateRange;
use App\Domain\Progress\ProgressService;
use Tests\Support\PeriodFixture as F;

test('analytics cap each period at 100 while keeping exact means and excluding empty habits', function () {
    [$first, $second] = F::periods('2026-05-01', '2026-05-03');
    $progress = new ProgressService(new MeasurementRules);
    $habit = new PeriodMetrics;
    $habit->add($progress->evaluate($first, '20'));
    $habit->add($progress->evaluate($second, '0'));

    expect($habit->rates()['average_normalized_progress']->isEqualTo(50))->toBeTrue()
        ->and(PeriodMetrics::equalWeightRates([$habit, new PeriodMetrics])['average_normalized_progress']->isEqualTo(50))->toBeTrue()
        ->and(PeriodMetrics::equalWeightRates([new PeriodMetrics]))->toBe([
            'participation_rate' => null, 'completion_rate' => null, 'average_normalized_progress' => null,
        ]);
});

test('prior calendar selection caps shorter months and includes the corresponding wall-clock microsecond', function () {
    $march = AnalyticsRange::resolve('this_month', F::utc('2026-03-31T13:15:00.123456Z'), null);
    expect($march->previous->from->toDateString())->toBe('2026-02-01')
        ->and($march->previous->until->toISOString())->toBe('2026-03-01T00:00:00.000000Z');

    $year = AnalyticsRange::resolve('this_year', F::utc('2026-03-28T13:15:00.123456Z'), null);
    expect($year->previous->from->toDateString())->toBe('2025-01-01')
        ->and($year->previous->until->toISOString())->toBe('2025-03-28T13:15:00.123457Z');

    $custom = AnalyticsRange::resolve('custom', F::utc('2026-03-31'), new LocalDateRange('2026-01-01', '2026-01-07'));
    expect($custom->previous->from->toDateString())->toBe('2025-12-25')
        ->and($custom->previous->until->toDateString())->toBe('2026-01-01');
});
