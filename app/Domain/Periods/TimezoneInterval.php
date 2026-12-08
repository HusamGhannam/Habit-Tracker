<?php

namespace App\Domain\Periods;

use Carbon\CarbonImmutable;

final readonly class TimezoneInterval
{
    public function __construct(
        public CarbonImmutable $from,
        public ?CarbonImmutable $until,
        public string $timezone,
        public string $release,
        public CivilTimezoneRules $rules,
    ) {}
}
