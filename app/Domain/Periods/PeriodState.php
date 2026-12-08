<?php

namespace App\Domain\Periods;

enum PeriodState: string
{
    case Ongoing = 'ongoing';
    case Finished = 'finished';
}
