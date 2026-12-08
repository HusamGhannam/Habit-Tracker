<?php

namespace App\Domain\Progress;

use Carbon\CarbonImmutable;

final readonly class TrackingActivity
{
    public function __construct(public CarbonImmutable $performedAt, public string $amount) {}
}
