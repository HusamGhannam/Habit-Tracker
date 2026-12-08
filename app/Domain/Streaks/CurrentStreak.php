<?php

namespace App\Domain\Streaks;

use App\Domain\Periods\TrackingFrequency;

final readonly class CurrentStreak
{
    public function __construct(
        public int $length,
        public TrackingFrequency $frequency,
        public StreakState $state,
        public bool $provisional,
    ) {}
}
