<?php

use App\Domain\Measurement\MeasurementRules;
use App\Domain\Periods\PeriodBounds;
use App\Domain\Periods\PeriodState;
use App\Domain\Periods\TimezoneInterval;
use App\Domain\Progress\ProgressService;
use App\Domain\Progress\ProgressStatus;
use App\Infrastructure\Timezone\ArchivedTimezoneRules;
use Tests\Support\PeriodFixture as Fixture;
use Tests\Support\UsesTimezoneArchive;

uses(UsesTimezoneArchive::class);

test('archived timezone rules preserve eligible 23 and 25 hour days without attributing entries twice', function (
    string $start, string $next, int $hours, string $firstEntry, string $secondEntry,
) {
    $from = Fixture::utc($start);
    $until = Fixture::utc($next);
    $range = new PeriodBounds($from, $until->addMicrosecond());
    config(['habits.tzdb_release' => '2026c']);
    $rules = app(ArchivedTimezoneRules::class)->between('2025b', 'America/New_York', $range);
    $zone = new TimezoneInterval($from, null, 'America/New_York', '2025b', $rules);
    $periods = Fixture::periods($start, $next, zones: [$zone], range: $range);
    $progress = iterator_to_array((new ProgressService(new MeasurementRules))->evaluatePeriods($periods, [
        Fixture::activity($firstEntry, '2'),
        Fixture::activity($secondEntry, '8'),
        Fixture::activity($next, '3'),
    ], $until));

    expect($periods)->toHaveCount(2)
        ->and($periods[0]->isEligible())->toBeTrue()
        ->and($periods[0]->state)->toBe(PeriodState::Finished)
        ->and($periods[0]->bounds->until->getTimestamp() - $periods[0]->bounds->from->getTimestamp())->toBe($hours * 3600)
        ->and($periods[0]->bounds->until->equalTo($periods[1]->bounds->from))->toBeTrue()
        ->and((string) $progress[0]->amount)->toBe('10.000')
        ->and($progress[0]->status)->toBe(ProgressStatus::Completed)
        ->and((string) $progress[1]->amount)->toBe('3.000');
})->with([
    'spring gap' => [
        '2026-03-08T05:00:00Z', '2026-03-09T04:00:00Z', 23, '2026-03-08T06:30:00Z', '2026-03-08T07:30:00Z',
    ],
    'fall repeat of 01:30' => [
        '2026-11-01T04:00:00Z', '2026-11-02T05:00:00Z', 25, '2026-11-01T05:30:00Z', '2026-11-01T06:30:00Z',
    ],
]);
