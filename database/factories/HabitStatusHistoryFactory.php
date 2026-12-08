<?php

namespace Database\Factories;

use App\Models\Habit;
use App\Models\HabitStatusHistory;
use Illuminate\Database\Eloquent\Factories\Factory;

/** @extends Factory<HabitStatusHistory> */
class HabitStatusHistoryFactory extends Factory
{
    public function definition(): array
    {
        return [
            'habit_id' => Habit::factory(),
            'status' => 'active',
            'effective_at' => now(),
        ];
    }
}
