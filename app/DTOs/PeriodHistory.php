<?php

namespace App\DTOs;

use App\Domain\Progress\ProgressResult;
use Carbon\CarbonImmutable;

final readonly class PeriodHistory
{
    /** @param list<ProgressResult> $periods */
    public function __construct(public array $periods, public CarbonImmutable $evaluatedAt) {}
}
