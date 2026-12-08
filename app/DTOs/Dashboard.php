<?php

namespace App\DTOs;

use Brick\Math\BigRational;
use Carbon\CarbonImmutable;
use Illuminate\Support\Collection;

final readonly class Dashboard
{
    /** @param Collection<int, HabitSummary> $habits */
    public function __construct(
        public Collection $habits,
        public int $activeCount,
        public int $completedCount,
        public ?BigRational $overallProgress,
        public CarbonImmutable $evaluatedAt,
    ) {}
}
