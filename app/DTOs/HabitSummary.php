<?php

namespace App\DTOs;

use App\Domain\Progress\ProgressResult;
use App\Domain\Streaks\Streaks;
use App\Models\Habit;
use App\Models\HabitTarget;
use Carbon\CarbonImmutable;

final readonly class HabitSummary
{
    public function __construct(
        public Habit $habit,
        public HabitTarget $effectiveTarget,
        public ?ProgressResult $progress,
        public ?Streaks $streaks,
        public CarbonImmutable $evaluatedAt,
    ) {}
}
