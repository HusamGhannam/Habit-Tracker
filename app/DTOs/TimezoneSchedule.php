<?php

namespace App\DTOs;

use App\Models\UserTimezoneHistory;

final readonly class TimezoneSchedule
{
    public function __construct(
        public UserTimezoneHistory $current,
        public ?UserTimezoneHistory $pending,
        public int $version,
    ) {}
}
