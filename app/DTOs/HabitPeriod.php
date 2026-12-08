<?php

namespace App\DTOs;

use App\Domain\Periods\TrackingPeriod;

final readonly class HabitPeriod
{
    public function __construct(public int $habitId, public TrackingPeriod $period) {}
}
