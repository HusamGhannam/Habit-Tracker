<?php

namespace App\Domain\Periods;

final readonly class TrackingPeriod
{
    /** @param list<IneligibilityReason> $ineligibilityReasons */
    public function __construct(
        public PeriodBounds $bounds,
        public PeriodBounds $naturalBounds,
        public TargetInterval $target,
        public TimezoneInterval $timezone,
        public bool $active,
        public PeriodState $state,
        public array $ineligibilityReasons,
        public bool $startsSequence,
    ) {}

    public function isEligible(): bool
    {
        return $this->active
            && $this->ineligibilityReasons === []
            && $this->bounds->from->equalTo($this->naturalBounds->from)
            && $this->bounds->until->equalTo($this->naturalBounds->until);
    }
}
