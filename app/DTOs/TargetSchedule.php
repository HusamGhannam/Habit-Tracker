<?php

namespace App\DTOs;

final readonly class TargetSchedule
{
    public function __construct(
        public TargetTimeline $targets,
        public int $version,
        public bool $streaksWillRestart,
        public bool $initialPartialPeriod,
    ) {}
}
