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

    public function localTime(CarbonImmutable $instant): CarbonImmutable
    {
        $at = $instant->getTimestamp();
        $offset = $this->initialOffset;

        foreach ($this->transitions as $utc => $nextOffset) {
            if ($utc > $at) {
                break;
            }
            $offset = $nextOffset;
        }

        return $instant->utc()->addSeconds($offset);
    }

    public function bounds(CarbonImmutable $instant, string $period = 'daily'): PeriodBounds
    {
        // Represent civil dates with UTC arithmetic, then resolve their boundaries using the archived offsets.
        $local = $this->localTime($instant);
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

    /**
     * Project a local-date interval onto this timezone's UTC timeline.
     * An offset change can repeat part of a date or skip it entirely.
     *
     * @return list<PeriodBounds>
     */
    public function matchingIntervals(?CarbonImmutable $localFrom, ?CarbonImmutable $localUntil, PeriodBounds $window): array
    {
        $intervals = [];
        foreach ($this->offsetsWithin($window, $localFrom, $localUntil) as [$bounds]) {
            $intervals[] = $bounds;
        }

        return $intervals;
    }

    /** @return iterable<array{PeriodBounds, int}> */
    public function offsetsWithin(
        PeriodBounds $window, ?CarbonImmutable $localFrom = null, ?CarbonImmutable $localUntil = null,
    ): iterable {
        $begin = $window->from;
        $offset = $this->initialOffset;

        foreach ($this->transitions as $utc => $nextOffset) {
            $change = CarbonImmutable::createFromTimestampUTC($utc);
            if ($change->lessThanOrEqualTo($begin)) {
                $offset = $nextOffset;

                continue;
            }
            if ($change->greaterThanOrEqualTo($window->until)) {
                break;
            }

            $match = $this->intersectOffset($localFrom, $localUntil, $begin, $change, $offset);
            if ($match !== null) {
                yield [$match, $offset];
            }
            $begin = $change;
            $offset = $nextOffset;
        }

        $match = $this->intersectOffset($localFrom, $localUntil, $begin, $window->until, $offset);
        if ($match !== null) {
            yield [$match, $offset];
        }
    }

    private function intersectOffset(
        ?CarbonImmutable $localFrom,
        ?CarbonImmutable $localUntil,
        CarbonImmutable $begin,
        CarbonImmutable $end,
        int $offset,
    ): ?PeriodBounds {
        $from = max($begin, $localFrom?->subSeconds($offset) ?? $begin);
        $until = min($end, $localUntil?->subSeconds($offset) ?? $end);

        return $from->lessThan($until) ? new PeriodBounds($from, $until) : null;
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
