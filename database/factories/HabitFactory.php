<?php

namespace Database\Factories;

use App\Models\Habit;
use App\Models\User;
use Illuminate\Database\Eloquent\Factories\Factory;

/** @extends Factory<Habit> */
class HabitFactory extends Factory
{
    public function definition(): array
    {
        return [
            'user_id' => User::factory(),
            'name' => fake()->words(3, asText: true),
            'unit' => 'minutes',
            'allows_decimal' => true,
            'icon' => 'clock',
            'color' => '#336699',
            'start_at' => now(),
            'display_order' => 0,
        ];
    }
}
