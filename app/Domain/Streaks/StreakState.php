<?php

namespace App\Domain\Streaks;

enum StreakState: string
{
    case Secured = 'secured';
    case Pending = 'pending';
    case Broken = 'broken';
}
