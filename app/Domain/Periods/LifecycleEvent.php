<?php

namespace App\Domain\Periods;

use Carbon\CarbonImmutable;

final readonly class LifecycleEvent
{
    public function __construct(public CarbonImmutable $from, public bool $active) {}
}
