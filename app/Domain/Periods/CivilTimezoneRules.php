<?php

namespace App\Domain\Periods;

use Carbon\CarbonImmutable;
use InvalidArgumentException;
use LogicException;

final readonly class CivilTimezoneRules
{
    /** @param array<int, int> $transitions UTC Unix seconds mapped to the offset in effect */
    public function __construct(private int $initialOffset, private array $transitions) {}

    public function nextBoundary(CarbonImmutable $instant, string $period = 'daily'): CarbonImmutable
    {
        $at = $instant->getTimestamp();
        $offset = $this->initialOffset;

        foreach ($this->transitions as $utc => $nextOffset) {
            if ($utc > $at) {
                break;
            }
            $offset = $nextOffset;
        }

        // Represent the civil calendar in UTC to avoid applying the host's timezone rules.
        $local = CarbonImmutable::createFromTimestampUTC($at + $offset);
        $boundary = match ($period) {
            'daily' => $local->startOfDay()->addDay(),
            'weekly' => $local->startOfWeek(CarbonImmutable::MONDAY)->addWeek(),
            'monthly' => $local->startOfMonth()->addMonth(),
            default => throw new InvalidArgumentException('Unsupported calendar period.'),
        };
        $wallTime = $boundary->getTimestamp();

        foreach ($this->transitions as $utc => $nextOffset) {
            if ($utc <= $at) {
                continue;
            }

            $candidate = max($at, $wallTime - $offset);
            if ($candidate < $utc) {
                return CarbonImmutable::createFromTimestampUTC($candidate);
            }

            $at = $utc;
            $offset = $nextOffset;
        }

        $candidate = CarbonImmutable::createFromTimestampUTC(max($at, $wallTime - $offset));
        if ($candidate->lessThanOrEqualTo($instant)) {
            throw new LogicException('A calendar boundary must be in the future.');
        }

        return $candidate;
    }
}
