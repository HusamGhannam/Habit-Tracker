<?php

namespace App\Domain\Progress;

use App\Domain\Measurement\MeasurementRules;
use App\Domain\Periods\TrackingPeriod;
use Brick\Math\BigDecimal;
use Brick\Math\BigRational;
use Carbon\CarbonImmutable;
use Generator;
use InvalidArgumentException;

final class ProgressService
{
    public function __construct(private MeasurementRules $measurement) {}

    /** Evaluate an exact total prepared in SQL or by the activity sweep. */
    public function evaluate(TrackingPeriod $period, string|BigDecimal $total): ProgressResult
    {
        $decimal = BigDecimal::of($total)->toScale(3);
        if ($decimal->isNegative()) {
            throw new InvalidArgumentException('A period total cannot be negative.');
        }

        $target = BigDecimal::of($this->measurement->amount($period->target->amount, $period->target->allowsDecimal));
        $comparison = $decimal->compareTo($target);
        $percentage = $decimal->multipliedBy(100)->toBigRational()->dividedBy($target);
        $status = match (true) {
            $decimal->isZero() => ProgressStatus::NotStarted,
            $comparison < 0 => ProgressStatus::InProgress,
            $comparison === 0 => ProgressStatus::Completed,
            default => ProgressStatus::Exceeded,
        };

        return new ProgressResult(
            $period,
            $decimal,
            $target,
            BigDecimal::max('0.000', $target->minus($decimal)),
            $percentage,
            BigRational::min($percentage, 100),
            $status,
        );
    }

    /**
     * Attribute sorted activity to sorted half-open segments in one pass. Every period yields
     * a result, including those with no entries. Activity outside the supplied periods is ignored.
     *
     * @param  iterable<TrackingPeriod>  $periods
     * @param  iterable<TrackingActivity>  $activity
     * @return Generator<int, ProgressResult>
     */
    public function evaluatePeriods(iterable $periods, iterable $activity, CarbonImmutable $evaluatedAt): Generator
    {
        $entries = $this->chronologicalActivity($activity);
        $previousEnd = null;

        foreach ($periods as $period) {
            if ($previousEnd !== null && $period->bounds->from->lessThan($previousEnd)) {
                throw new InvalidArgumentException('Tracking periods must be ordered and cannot overlap.');
            }

            while ($entries->valid() && $entries->current()->performedAt->lessThan($period->bounds->from)) {
                $entries->next();
            }

            $total = BigDecimal::of('0.000');
            while ($entries->valid() && $period->bounds->contains($entries->current()->performedAt)
                && $entries->current()->performedAt->lessThanOrEqualTo($evaluatedAt)) {
                $total = $total->plus($this->measurement->amount($entries->current()->amount, $period->target->allowsDecimal));
                $entries->next();
            }

            yield $this->evaluate($period, $total);
            $previousEnd = $period->bounds->until;
        }
    }

    /** @param iterable<TrackingActivity> $activity
     * @return Generator<int, TrackingActivity>
     */
    private function chronologicalActivity(iterable $activity): Generator
    {
        $previous = null;

        foreach ($activity as $entry) {
            if ($previous !== null && $entry->performedAt->lessThan($previous)) {
                throw new InvalidArgumentException('Activity must be in chronological order.');
            }

            yield $entry;
            $previous = $entry->performedAt;
        }
    }
}
