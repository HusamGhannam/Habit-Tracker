<?php

namespace Database\Factories;

use App\Models\Habit;
use App\Models\HabitEntry;
use Illuminate\Database\Eloquent\Factories\Factory;

/** @extends Factory<HabitEntry> */
class HabitEntryFactory extends Factory
{
    public function definition(): array
    {
        return [
            'habit_id' => Habit::factory(),
            'amount' => '1.250',
            'performed_at' => now(),
        ];
    }
}
