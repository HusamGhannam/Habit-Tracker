<?php

namespace App\Domain\Periods;

enum IneligibilityReason: string
{
    case InitialPartial = 'initial_partial';
    case TargetTransition = 'target_transition';
    case TimezoneTransition = 'timezone_transition';
    case Archived = 'archived';
    case ArchivalInterruption = 'archival_interruption';
    case RestorationPartial = 'restoration_partial';
}
