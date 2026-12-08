<?php

namespace App\Domain\Progress;

enum ProgressStatus: string
{
    case NotStarted = 'not_started';
    case InProgress = 'in_progress';
    case Completed = 'completed';
    case Exceeded = 'exceeded';
}
