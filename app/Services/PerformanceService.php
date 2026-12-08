<?php

namespace App\Services;

use App\Domain\Periods\LifecycleEvent;
use App\Domain\Periods\LocalDateRange;
use App\Domain\Periods\PeriodBounds;
use App\Domain\Periods\PeriodService;
use App\Domain\Periods\PeriodState;
use App\Domain\Periods\TargetInterval;
use App\Domain\Periods\TrackingFrequency;
use App\Domain\Progress\ProgressResult;
use App\Domain\Progress\ProgressService;
use App\Domain\Streaks\StreakService;
use App\DTOs\HabitDefinition;
use App\DTOs\HabitPerformance;
use App\DTOs\HabitPeriod;
use App\DTOs\HabitSummary;
use App\DTOs\PeriodHistory;
use App\DTOs\TargetTimeline;
use App\Models\Habit;
use App\Models\HabitStatusHistory;
use App\Models\HabitTarget;
use App\Models\User;
use App\Queries\HabitQuery;
use App\Queries\PerformanceQuery;
use Brick\Math\BigDecimal;
use Carbon\CarbonImmutable;
use Generator;
use Illuminate\Support\Collection;

final class PerformanceService
{
    public function __construct(
        private HabitQuery $habits,
        private PerformanceQuery $query,
        private HistoricalCalendar $calendar,
        private ReadSnapshot $snapshot,
        private PeriodService $periods,
        private ProgressService $progress,
        private StreakService $streaks,
    ) {}

    public function summary(User $user, int|string $habitId): HabitSummary
    {
        return $this->single($user, $habitId, true, false)->summary;
    }

    public function details(User $user, string $habitId): HabitPerformance
    {
        return $this->single($user, $habitId);
    }

    public function current(User $user, string $habitId): HabitSummary
    {
        return $this->single($user, $habitId, false, false)->summary;
    }

    private function single(User $user, int|string $habitId, bool $withHistory = true, bool $includeArchived = true): HabitPerformance
    {
        return $this->snapshot->forUser($user, function (CarbonImmutable $at) use ($user, $habitId, $withHistory, $includeArchived): HabitPerformance {
            $habit = $this->habits->owned($user, $habitId);

            return $this->batch($user, collect([$habit]), $at, $withHistory, $includeArchived)->sole();
        });
    }

    /**
     * Evaluate a batch of owned habits inside the caller's read snapshot.
     *
     * @param  Collection<int, Habit>  $habits
     * @return Collection<int, HabitPerformance>
     */
    public function batch(
        User $user, Collection $habits, CarbonImmutable $at, bool $withHistory = true, bool $includeArchived = false,
    ): Collection {
        if ($habits->isEmpty()) {
            return collect();
        }

        $targetHistory = $this->query->targets($habits->pluck('id')->all());
        $candidates = $includeArchived ? $habits : $habits->where('status', 'active');

        $evaluatedIds = $candidates->keyBy('id');
        $progress = $this->batchProgress($user, $candidates, $targetHistory, $at, $withHistory);
        $results = collect();

        foreach ($habits as $habit) {
            $timeline = TargetTimeline::at($targetHistory->get($habit->id, collect()), $at);
            $unit = $timeline->current->unit;
            $lifetimeAmount = BigDecimal::of('0.000');
            $live = null;
            $stream = (static function () use ($progress, $habit, $unit, &$lifetimeAmount, &$live): Generator {
                while ($progress->valid() && $progress->current()[0] === $habit->id) {
                    [, $result] = $progress->current();
                    if ($result->period->active && $result->period->state === PeriodState::Ongoing) {
                        $live = $result;
                    }
                    if ($result->period->target->unit === $unit) {
                        $lifetimeAmount = $lifetimeAmount->plus($result->amount);
                    }

                    yield $result;
                    $progress->next();
                }
            })();

            if ($withHistory && $evaluatedIds->has($habit->id)) {
                $streaks = $this->streaks->evaluate($stream);
            } else {
                // Consume the current period and advance the shared result stream.
                iterator_count($stream);
                $streaks = null;
            }

            $results->push(new HabitPerformance(
                new HabitDefinition($habit, $timeline),
                new HabitSummary($habit, $timeline->current, $habit->status === 'active' ? $live : null, $streaks, $at),
                $lifetimeAmount,
            ));
        }

        return $results;
    }

    public function periodHistory(User $user, string $habitId, LocalDateRange $dates): PeriodHistory
    {
        return $this->snapshot->forUser($user, function (CarbonImmutable $at) use ($user, $habitId, $dates): PeriodHistory {
            $habit = $this->habits->owned($user, $habitId);
            $window = new PeriodBounds($habit->start_at, $at->addMicrosecond());
            $zones = $this->calendar->timeline($user, $window);
            $matches = $this->calendar->matchingIntervals($zones, $dates, $window);

            if ($matches === []) {
                return new PeriodHistory([], $at);
            }

            $habits = collect([$habit]);
            $history = $this->query->targets([$habit->id]);
            $lifecycle = $this->query->lifecycle([$habit->id]);
            $intersecting = $this->periodsInRange($habits, $history, $lifecycle, $zones, $matches, $at);
            $results = [];
            foreach ($this->evaluate($intersecting, $at) as [, $result]) {
                $results[] = $result;
            }

            return new PeriodHistory($results, $at);
        });
    }

    /**
     * @param  list<PeriodBounds>  $matches  Ordered, coalesced UTC intervals.
     * @return Generator<int, HabitPeriod>
     */
    public function periodsInRange(
        Collection $habits, Collection $targets, Collection $lifecycle, array $zones, array $matches,
        CarbonImmutable $at, bool $finishedEligibleOnly = false,
    ): Generator {
        if ($matches === []) {
            return;
        }

        $span = new PeriodBounds($matches[0]->from, $matches[array_key_last($matches)]->until);
        foreach ($habits as $habit) {
            $index = 0;
            $periods = $this->habitPeriods(
                $habit, $targets->get($habit->id, collect()), $lifecycle->get($habit->id, collect()), $zones, $span, $at,
            );
            foreach ($periods as $item) {
                $period = $item->period;
                $bounds = $period->bounds;
                while (isset($matches[$index]) && $matches[$index]->until->lessThanOrEqualTo($bounds->from)) {
                    $index++;
                }
                $match = $matches[$index] ?? null;
                if ($match === null || ! $match->from->lessThan($bounds->until)) {
                    continue;
                }
                if ($finishedEligibleOnly && ($period->state !== PeriodState::Finished || ! $period->isEligible()
                    || $bounds->from->lessThan($match->from) || $bounds->until->greaterThan($match->until))) {
                    continue;
                }

                yield $item;
            }
        }
    }

    /** @return Generator<int, array{int, ProgressResult}> */
    private function batchProgress(
        User $user, Collection $habits, Collection $targetHistory, CarbonImmutable $at, bool $withHistory,
    ): Generator {
        if ($habits->isEmpty()) {
            return;
        }

        $through = $at->addMicrosecond();
        $zones = $this->calendar->timeline($user, new PeriodBounds($habits->min('start_at'), $through));
        $lifecycle = $this->query->lifecycle($habits->pluck('id')->all());
        $periods = (function () use ($habits, $targetHistory, $lifecycle, $zones, $at, $through, $withHistory): Generator {
            foreach ($habits as $habit) {
                $range = new PeriodBounds($withHistory ? $habit->start_at : $at, $through);
                yield from $this->habitPeriods(
                    $habit,
                    $targetHistory->get($habit->id, collect()),
                    $lifecycle->get($habit->id, collect()),
                    $zones,
                    $range,
                    $at,
                );
            }
        })();

        yield from $this->evaluate($periods, $at);
    }

    /** @return Generator<int, HabitPeriod> */
    private function habitPeriods(
        Habit $habit, Collection $history, Collection $lifecycle, array $zones, PeriodBounds $range, CarbonImmutable $at,
    ): Generator {
        $targets = $history->map(fn (HabitTarget $version): TargetInterval => new TargetInterval(
            $version->effective_from,
            $version->effective_until,
            TrackingFrequency::from($version->period),
            $version->target_amount,
            $version->unit,
            $version->allows_decimal,
        ))->all();
        $statuses = $lifecycle->map(fn (HabitStatusHistory $event): LifecycleEvent => new LifecycleEvent(
            $event->effective_at, $event->status === 'active',
        ))->all();

        foreach ($this->periods->periods($habit->start_at, $targets, $zones, $statuses, $range, $at) as $period) {
            yield new HabitPeriod($habit->id, $period);
        }
    }

    /** @param iterable<HabitPeriod> $periods
     * @return Generator<int, array{int, ProgressResult}>
     */
    public function evaluate(iterable $periods, CarbonImmutable $at): Generator
    {
        $batch = [];
        foreach ($periods as $period) {
            $batch[] = $period;
            if (count($batch) === 250) {
                yield from $this->evaluateBatch($batch, $at);
                $batch = [];
            }
        }

        if ($batch !== []) {
            yield from $this->evaluateBatch($batch, $at);
        }
    }

    private function evaluateBatch(array $batch, CarbonImmutable $at): Generator
    {
        $totals = $this->query->totals($batch, $at);

        foreach ($batch as $index => $item) {
            yield [$item->habitId, $this->progress->evaluate($item->period, $totals[$index])];
        }
    }
}
