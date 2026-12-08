<?php

namespace Database\Factories;

use App\Models\Habit;
use App\Models\HabitTarget;
use Illuminate\Database\Eloquent\Factories\Factory;

/** @extends Factory<HabitTarget> */
class HabitTargetFactory extends Factory
{
    public function definition(): array
    {
        return [
            'habit_id' => Habit::factory(),
            'target_amount' => '15.000',
            'unit' => 'minutes',
            'allows_decimal' => true,
            'period' => 'daily',
            'effective_from' => now(),
        ];
    }
}
