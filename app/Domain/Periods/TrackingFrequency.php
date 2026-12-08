<?php

namespace App\Domain\Periods;

enum TrackingFrequency: string
{
    case Daily = 'daily';
    case Weekly = 'weekly';
    case Monthly = 'monthly';
}
