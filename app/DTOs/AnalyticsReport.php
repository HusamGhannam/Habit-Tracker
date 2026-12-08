<?php

namespace App\DTOs;

use App\Domain\Periods\PeriodBounds;
use Carbon\CarbonImmutable;

final readonly class AnalyticsReport
{
    public function __construct(
        public array $data,
        public PeriodBounds $dates,
        public CarbonImmutable $evaluatedAt,
        public string $timezone,
        public bool $reportsHistoricalRates,
    ) {}
}
