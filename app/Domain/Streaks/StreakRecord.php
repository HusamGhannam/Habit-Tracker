<?php

namespace App\Domain\Streaks;

final readonly class StreakRecord
{
    public function __construct(public int $confirmedLength, public int $length) {}

    public function isProvisional(): bool
    {
        return $this->length > $this->confirmedLength;
    }
}
