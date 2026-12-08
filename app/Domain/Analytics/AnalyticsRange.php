<?php

namespace App\Domain\Analytics;

use App\Domain\Periods\LocalDateRange;
use App\Domain\Periods\PeriodBounds;
use Carbon\CarbonImmutable;

final readonly class AnalyticsRange
{
    private function __construct(public PeriodBounds $current, public ?PeriodBounds $previous) {}

    public static function allTime(PeriodBounds $observed): self
    {
        return new self($observed, null);
    }

    public static function resolve(string $range, CarbonImmutable $now, ?LocalDateRange $custom): self
    {
        $today = $now->startOfDay();
        $tomorrow = $today->addDay();

        if ($range === 'this_month' || $range === 'this_year') {
            $month = $range === 'this_month';
            $start = $month ? $today->startOfMonth() : $today->startOfYear();
            $priorStart = $month ? $start->subMonth() : $start->subYear();
            $priorThrough = $month ? $now->subMonthNoOverflow() : $now->subYearNoOverflow();

            // If the corresponding day does not exist, the shorter prior month is already complete.
            $priorEnd = $priorThrough->day !== $now->day
                ? $priorThrough->addDay()->startOfDay()
                : $priorThrough->addMicrosecond();

            return new self(new PeriodBounds($start, $tomorrow), new PeriodBounds($priorStart, $priorEnd));
        }

        $from = match ($range) {
            'last_7_days' => $today->subDays(6),
            'last_30_days' => $today->subDays(29),
            'last_90_days' => $today->subDays(89),
            'custom' => $custom->from,
        };
        $until = $range === 'custom' ? $custom->until : $tomorrow;
        $days = (int) $from->diffInDays($until);

        return new self(new PeriodBounds($from, $until), new PeriodBounds($from->subDays($days), $from));
    }
}
