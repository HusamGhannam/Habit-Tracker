<?php

namespace App\DTOs;

use App\Models\Habit;

final readonly class HabitDefinition
{
    public function __construct(public Habit $habit, public TargetTimeline $targets) {}
}
