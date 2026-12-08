<?php

namespace Tests\Support;

use App\Domain\Periods\CivilTimezoneRules;
use App\Domain\Periods\LifecycleEvent;
use App\Domain\Periods\PeriodBounds;
use App\Domain\Periods\PeriodService;
use App\Domain\Periods\TargetInterval;
use App\Domain\Periods\TimezoneInterval;
use App\Domain\Periods\TrackingFrequency;
use App\Domain\Periods\TrackingPeriod;
use App\Domain\Progress\TrackingActivity;
use Carbon\CarbonImmutable;

final class PeriodFixture
{
    public static function utc(string $iso): CarbonImmutable
    {
        return CarbonImmutable::parse($iso, 'UTC')->utc();
    }

    public static function target(
        string $from,
        ?string $until = null,
        TrackingFrequency $frequency = TrackingFrequency::Daily,
        string $amount = '10',
        string $unit = 'minutes',
    ): TargetInterval {
        return new TargetInterval(self::utc($from), $until === null ? null : self::utc($until), $frequency, $amount, $unit, true);
    }

    public static function zone(string $from, ?string $until = null, int $offset = 0, string $name = 'UTC'): TimezoneInterval
    {
        return new TimezoneInterval(
            self::utc($from), $until === null ? null : self::utc($until), $name, '2025b', new CivilTimezoneRules($offset, []),
        );
    }

    public static function event(string $instant, bool $active = true): LifecycleEvent
    {
        return new LifecycleEvent(self::utc($instant), $active);
    }

    public static function activity(string $instant, string $amount): TrackingActivity
    {
        return new TrackingActivity(self::utc($instant), $amount);
    }

    /** @return list<TrackingPeriod> */
    public static function periods(
        string $start,
        string $at,
        ?array $targets = null,
        ?array $zones = null,
        ?array $events = null,
        ?PeriodBounds $range = null,
    ): array {
        return iterator_to_array((new PeriodService)->periods(
            self::utc($start),
            $targets ?? [self::target($start)],
            $zones ?? [self::zone($start)],
            $events ?? [self::event($start)],
            $range ?? new PeriodBounds(self::utc($start), self::utc($at)->addMicrosecond()),
            self::utc($at),
        ));
    }
}
