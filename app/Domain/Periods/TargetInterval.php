<?php

namespace App\Domain\Periods;

use Carbon\CarbonImmutable;

final readonly class TargetInterval
{
    public function __construct(
        public CarbonImmutable $from,
        public ?CarbonImmutable $until,
        public TrackingFrequency $frequency,
        public string $amount,
        public string $unit,
        public bool $allowsDecimal,
    ) {}
}
