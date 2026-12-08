<?php

namespace App\DTOs;

use App\Models\User;

final readonly class AccountProfile
{
    public function __construct(public User $user, public string $timezone) {}
}
