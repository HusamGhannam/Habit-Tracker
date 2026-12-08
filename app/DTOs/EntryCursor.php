<?php

namespace App\DTOs;

use Carbon\CarbonImmutable;

final readonly class EntryCursor
{
    public function __construct(public CarbonImmutable $performedAt, public int $id) {}
}
