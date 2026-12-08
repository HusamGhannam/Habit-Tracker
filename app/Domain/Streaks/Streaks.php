<?php

namespace App\Domain\Streaks;

final readonly class Streaks
{
    public function __construct(public StreakResult $participation, public StreakResult $perfect) {}
}
