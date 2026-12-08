<?php

namespace Database\Factories;

use App\Models\IdempotencyKey;
use App\Models\User;
use Illuminate\Database\Eloquent\Factories\Factory;

/** @extends Factory<IdempotencyKey> */
class IdempotencyKeyFactory extends Factory
{
    public function definition(): array
    {
        return [
            'user_id' => User::factory(),
            'key' => fake()->uuid(),
            'operation' => 'create_entry',
            'request_hash' => hash('sha256', fake()->uuid()),
            'resource_type' => 'habit_entry',
            'resource_id' => 1,
            'result_status' => 201,
            'expires_at' => now()->addDays(7),
        ];
    }
}
