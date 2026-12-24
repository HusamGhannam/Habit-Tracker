<?php

return [
    'enabled' => env('HABIT_PERSONAL_MODE', false),
    'owner_email' => env('HABIT_OWNER_EMAIL'),
    'owner_timezone' => env('HABIT_OWNER_TIMEZONE', 'UTC'),
    'recovery_digests' => env('HABIT_RECOVERY_DIGESTS', ''),
];
