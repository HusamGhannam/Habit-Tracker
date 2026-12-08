<?php

namespace Database\Factories;

use App\Models\User;
use App\Models\UserTimezoneHistory;
use Illuminate\Database\Eloquent\Factories\Factory;

/** @extends Factory<UserTimezoneHistory> */
class UserTimezoneHistoryFactory extends Factory
{
    public function definition(): array
    {
        return [
            'user_id' => User::factory(),
            'timezone' => 'UTC',
            'tzdb_release' => '2025b',
            'effective_from' => now(),
        ];
    }
}
