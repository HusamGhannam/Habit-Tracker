<?php

namespace App\Domain\Streaks;

final readonly class StreakResult
{
    /** @param array<string, StreakRecord> $longestByFrequency */
    public function __construct(public ?CurrentStreak $current, public array $longestByFrequency) {}
}
