<?php

namespace App\Domain\Periods;

use Carbon\CarbonImmutable;
use InvalidArgumentException;

final readonly class CivilTimezoneRules
{
    /** @param array<int, int> $transitions UTC Unix seconds in ascending order mapped to the offset in effect */
    public function __construct(private int $initialOffset, private array $transitions) {}

    public function nextBoundary(CarbonImmutable $instant, string $period = 'daily'): CarbonImmutable
    {
        return $this->bounds($instant, $period)->until;
    }

    public function bounds(CarbonImmutable $instant, string $period = 'daily'): PeriodBounds
    {
        $at = $instant->getTimestamp();
        $offset = $this->initialOffset;

        foreach ($this->transitions as $utc => $nextOffset) {
            if ($utc > $at) {
                break;
            }
            $offset = $nextOffset;
        }

        // Represent civil dates with UTC arithmetic, then resolve their boundaries using the archived offsets.
        $local = CarbonImmutable::createFromTimestampUTC($at + $offset);
        $wallStart = match ($period) {
            'daily' => $local->startOfDay(),
            'weekly' => $local->startOfWeek(CarbonImmutable::MONDAY),
            'monthly' => $local->startOfMonth(),
            default => throw new InvalidArgumentException('Unsupported calendar period.'),
        };

        $start = $this->resolveBoundary($wallStart);
        while (true) {
            $wallStart = match ($period) {
                'daily' => $wallStart->addDay(),
                'weekly' => $wallStart->addWeek(),
                'monthly' => $wallStart->addMonth(),
            };
            $end = $this->resolveBoundary($wallStart);

            if ($end->greaterThan($instant)) {
                return new PeriodBounds($start, $end);
            }

            // A backward transition may put the civil clock before a boundary that already occurred.
            $start = $end;
        }
    }

    private function resolveBoundary(CarbonImmutable $civil): CarbonImmutable
    {
        $wallTime = $civil->getTimestamp();
        $candidate = $wallTime - $this->initialOffset;

        foreach ($this->transitions as $utc => $offset) {
            if ($candidate < $utc) {
                break;
            }

            // In a gap, use the transition itself. In a repeat, the earlier candidate already won.
            $candidate = max($utc, $wallTime - $offset);
        }

        return CarbonImmutable::createFromTimestampUTC($candidate);
    }
}
