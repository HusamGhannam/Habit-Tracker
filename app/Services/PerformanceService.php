<?php

namespace App\Services;

use App\Domain\Periods\LifecycleEvent;
use App\Domain\Periods\PeriodBounds;
use App\Domain\Periods\PeriodService;
use App\Domain\Periods\TargetInterval;
use App\Domain\Periods\TimezoneInterval;
use App\Domain\Periods\TrackingFrequency;
use App\Domain\Progress\ProgressResult;
use App\Domain\Progress\ProgressService;
use App\Domain\Streaks\StreakService;
use App\DTOs\HabitSummary;
use App\DTOs\TargetTimeline;
use App\Infrastructure\Timezone\ArchivedTimezoneRules;
use App\Models\Habit;
use App\Models\HabitStatusHistory;
use App\Models\HabitTarget;
use App\Models\User;
use App\Queries\HabitQuery;
use App\Queries\PerformanceQuery;
use Carbon\CarbonImmutable;
use Generator;
use Illuminate\Support\Facades\DB;

final class PerformanceService
{
    public function __construct(
        private HabitQuery $habits,
        private PerformanceQuery $query,
        private ArchivedTimezoneRules $timezones,
        private PeriodService $periods,
        private ProgressService $progress,
        private StreakService $streaks,
    ) {}

    public function summary(User $user, int $habitId): HabitSummary
    {
        $nested = DB::transactionLevel() > 0;

        return DB::transaction(function () use ($user, $habitId, $nested): HabitSummary {
            if ($nested) {
                // An existing transaction may already have executed SQL, so protect its user snapshot.
                User::query()->sharedLock()->findOrFail($user->id);
            } else {
                DB::statement('SET TRANSACTION ISOLATION LEVEL REPEATABLE READ READ ONLY');
            }

            $at = CarbonImmutable::now('UTC');
            $habit = $this->habits->owned($user, $habitId);
            $history = $habit->targets()->orderBy('effective_from')->get();
            $target = TargetTimeline::at($history, $at)->current;
            if ($habit->status === 'archived') {
                return new HabitSummary($habit, $target, null, null, $at);
            }

            $range = new PeriodBounds($habit->start_at, $at->addMicrosecond());
            $targets = $history->map(fn (HabitTarget $version): TargetInterval => new TargetInterval(
                $version->effective_from,
                $version->effective_until,
                TrackingFrequency::from($version->period),
                $version->target_amount,
                $version->unit,
                $version->allows_decimal,
            ))->all();

            $rules = [];
            $zones = [];
            foreach ($this->query->timezones($user, $habit, $at) as $zone) {
                $key = $zone->tzdb_release.'/'.$zone->timezone;
                $rules[$key] ??= $this->timezones->between($zone->tzdb_release, $zone->timezone, $range);
                $zones[] = new TimezoneInterval(
                    $zone->effective_from, $zone->effective_until, $zone->timezone, $zone->tzdb_release, $rules[$key],
                );
            }

            $lifecycle = $habit->statusHistory()->orderBy('effective_at')->get()
                ->map(fn (HabitStatusHistory $event): LifecycleEvent => new LifecycleEvent($event->effective_at, $event->status === 'active'))
                ->all();
            $periods = $this->periods->periods($habit->start_at, $targets, $zones, $lifecycle, $range, $at);

            $live = null;
            $results = $this->evaluate($habit, $periods, $at);
            $streaks = $this->streaks->evaluate((static function () use ($results, &$live): Generator {
                foreach ($results as $progress) {
                    $live = $progress;
                    yield $progress;
                }
            })());

            return new HabitSummary($habit, $target, $live, $streaks, $at);
        });
    }

    /** @return Generator<int, ProgressResult> */
    private function evaluate(Habit $habit, iterable $periods, CarbonImmutable $at): Generator
    {
        $batch = [];

        foreach ($periods as $period) {
            $batch[] = $period;
            if (count($batch) === 250) {
                yield from $this->evaluateBatch($habit, $batch, $at);
                $batch = [];
            }
        }

        if ($batch !== []) {
            yield from $this->evaluateBatch($habit, $batch, $at);
        }
    }

    /** @return Generator<int, ProgressResult> */
    private function evaluateBatch(Habit $habit, array $batch, CarbonImmutable $at): Generator
    {
        $totals = $this->query->totals($habit, $batch, $at);

        foreach ($batch as $index => $period) {
            yield $this->progress->evaluate($period, $totals[$index]);
        }
    }
}
