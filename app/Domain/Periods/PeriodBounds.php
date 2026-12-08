<?php

namespace App\Domain\Periods;

use Carbon\CarbonImmutable;
use InvalidArgumentException;

final readonly class PeriodBounds
{
    public function __construct(public CarbonImmutable $from, public CarbonImmutable $until)
    {
        if (! $from->lessThan($until)) {
            throw new InvalidArgumentException('A period must end after it starts.');
        }
    }

    public function contains(CarbonImmutable $instant): bool
    {
        return $instant->greaterThanOrEqualTo($this->from) && $instant->lessThan($this->until);
    }
}
