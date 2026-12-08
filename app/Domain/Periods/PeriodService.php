<?php

namespace App\Domain\Periods;

use Carbon\CarbonImmutable;
use Generator;
use InvalidArgumentException;

final class PeriodService
{
    /**
     * Return whole historical segments that intersect the requested range.
     * Each timeline is ordered and includes the version in force at the first returned instant.
     * Supply full history to evaluate lifetime streaks.
     *
     * @param  list<TargetInterval>  $targets
     * @param  list<TimezoneInterval>  $timezones
     * @param  list<LifecycleEvent>  $lifecycle
     * @return Generator<int, TrackingPeriod>
     */
    public function periods(
        CarbonImmutable $habitStart,
        array $targets,
        array $timezones,
        array $lifecycle,
        PeriodBounds $range,
        CarbonImmutable $evaluatedAt,
    ): Generator {
        $habitStart = $habitStart->utc();
        $cursor = max($habitStart, $range->from->utc());

        if (! $cursor->lessThan($range->until) || $cursor->greaterThan($evaluatedAt)) {
            return;
        }

        $this->validateTimeline($targets, interval: true);
        $this->validateTimeline($timezones, interval: true);
        $this->validateTimeline($lifecycle, interval: false);
        $targetIndex = $zoneIndex = $eventIndex = 0;

        while ($cursor->lessThan($range->until) && $cursor->lessThanOrEqualTo($evaluatedAt)) {
            $target = $this->covering($targets, $targetIndex, $cursor);
            $zone = $this->covering($timezones, $zoneIndex, $cursor);
            $event = $this->covering($lifecycle, $eventIndex, $cursor);
            $nextEvent = $lifecycle[$eventIndex + 1] ?? null;

            $natural = $zone->rules->bounds($cursor, $target->frequency->value);
            $start = max($natural->from, $habitStart, $target->from, $zone->from, $event->from)->utc();
            $end = min(
                $natural->until,
                $target->until ?? $natural->until,
                $zone->until ?? $natural->until,
                $nextEvent->from ?? $natural->until,
            )->utc();

            $previous = $targets[$targetIndex - 1] ?? null;
            $resetForTarget = $previous !== null && $target->from->equalTo($start)
                && ($previous->frequency !== $target->frequency || $previous->unit !== $target->unit);
            $resetForRestoration = $event->active && $event->from->greaterThan($habitStart) && $event->from->equalTo($start);

            yield new TrackingPeriod(
                new PeriodBounds($start, $end),
                $natural,
                $target,
                $zone,
                $event->active,
                $end->lessThanOrEqualTo($evaluatedAt) ? PeriodState::Finished : PeriodState::Ongoing,
                $this->ineligibilityReasons($start, $habitStart, $natural, $target, $zone, $event, $nextEvent),
                $resetForTarget || $resetForRestoration,
            );

            $cursor = $end;
        }
    }

    private function ineligibilityReasons(
        CarbonImmutable $segmentStart,
        CarbonImmutable $habitStart,
        PeriodBounds $natural,
        TargetInterval $target,
        TimezoneInterval $zone,
        LifecycleEvent $event,
        ?LifecycleEvent $nextEvent,
    ): array {
        $cuts = static fn (?CarbonImmutable $change): bool => $change !== null
            && $change->greaterThan($natural->from) && $change->lessThan($natural->until);
        $reasons = [];

        if ($segmentStart->equalTo($habitStart) && $cuts($habitStart)) {
            $reasons[] = IneligibilityReason::InitialPartial;
        }
        if (($target->from->greaterThan($habitStart) && $cuts($target->from)) || $cuts($target->until)) {
            $reasons[] = IneligibilityReason::TargetTransition;
        }
        if (($zone->from->greaterThan($habitStart) && $cuts($zone->from)) || $cuts($zone->until)) {
            $reasons[] = IneligibilityReason::TimezoneTransition;
        }
        if (! $event->active) {
            $reasons[] = IneligibilityReason::Archived;
        } else {
            if ($nextEvent?->active === false && $cuts($nextEvent->from)) {
                $reasons[] = IneligibilityReason::ArchivalInterruption;
            }
            if ($event->from->greaterThan($habitStart) && $cuts($event->from)) {
                $reasons[] = IneligibilityReason::RestorationPartial;
            }
        }

        return $reasons;
    }

    /** @template T of TargetInterval|TimezoneInterval|LifecycleEvent
     * @param  list<T>  $timeline
     * @return T
     */
    private function covering(array $timeline, int &$index, CarbonImmutable $at): TargetInterval|TimezoneInterval|LifecycleEvent
    {
        while (isset($timeline[$index + 1]) && $timeline[$index + 1]->from->lessThanOrEqualTo($at)) {
            $index++;
        }

        $current = $timeline[$index] ?? null;
        if ($current === null || $current->from->greaterThan($at) || ($current->until ?? null)?->lessThanOrEqualTo($at)) {
            throw new InvalidArgumentException('The prepared history does not cover the evaluated instant.');
        }

        return $current;
    }

    private function validateTimeline(array $timeline, bool $interval): void
    {
        $previous = null;

        foreach ($timeline as $version) {
            if ($previous !== null && ! $previous->from->lessThan($version->from)) {
                throw new InvalidArgumentException('History must be in strictly ascending order.');
            }
            if ($interval && (($previous !== null && ! $previous->until?->equalTo($version->from))
                || $version->until?->lessThanOrEqualTo($version->from))) {
                throw new InvalidArgumentException('Effective intervals must be nonempty and contiguous.');
            }
            if (! $interval && $previous !== null && $previous->active === $version->active) {
                throw new InvalidArgumentException('Lifecycle events must change habit status.');
            }

            $previous = $version;
        }
    }
}
