<?php

namespace App\Services;

use App\Domain\Analytics\AnalyticsRange;
use App\Domain\Analytics\PeriodMetrics;
use App\Domain\Periods\LocalDateRange;
use App\Domain\Periods\PeriodBounds;
use App\DTOs\AnalyticsReport;
use App\DTOs\TargetTimeline;
use App\Exceptions\ApiProblem;
use App\Models\User;
use App\Queries\AnalyticsQuery;
use App\Queries\HabitQuery;
use App\Queries\PerformanceQuery;
use Brick\Math\BigDecimal;
use Carbon\CarbonImmutable;
use Illuminate\Support\Collection;
use InvalidArgumentException;
use RuntimeException;

final class AnalyticsQueryService
{
    private const MAX_CELLS = 366;

    public function __construct(
        private ReadSnapshot $snapshot,
        private HistoricalCalendar $calendar,
        private HabitQuery $habits,
        private AnalyticsQuery $query,
        private PerformanceQuery $history,
        private PerformanceService $performance,
    ) {}

    public function report(User $user, string $view, array $input, ?string $pathHabit = null): AnalyticsReport
    {
        $preset = $input['range'] ?? 'last_30_days';
        try {
            $custom = $preset === 'custom' ? new LocalDateRange($input['from'], $input['to']) : null;
        } catch (InvalidArgumentException $exception) {
            throw new ApiProblem(422, 'INVALID_DATE_RANGE', $exception->getMessage());
        }

        return $this->snapshot->forUser($user, function (CarbonImmutable $at) use ($user, $view, $input, $pathHabit, $preset, $custom): AnalyticsReport {
            $includeArchived = filter_var($input['include_archived'] ?? true, FILTER_VALIDATE_BOOLEAN);
            $selected = $this->selectHabits($user, $pathHabit ?? $input['habit_id'] ?? null, $includeArchived, $at);
            if ($pathHabit !== null && $selected->isEmpty()) {
                throw new ApiProblem(404, 'RESOURCE_NOT_FOUND', 'The requested habit was not found.');
            }

            $start = $selected->min('start_at') ?? $at;
            $window = new PeriodBounds($start, $at->addMicrosecond());
            $zones = $this->calendar->timeline($user, $window);
            $currentZone = $zones[array_key_last($zones)] ?? throw new RuntimeException('The historical timezone timeline is unavailable.');
            $now = $currentZone->rules->localTime($at);
            $range = $preset === 'all_time'
                ? AnalyticsRange::allTime($this->observedDates($zones, $window))
                : AnalyticsRange::resolve($preset, $now, $custom);
            $segments = iterator_to_array($this->calendar->offsets($zones, $window, $range->current->from, $range->current->until), false);
            $mode = $input['mode'] ?? 'activity';
            $usesPeriods = ! in_array($view, ['behavior', 'heatmap'], true) || $mode === 'performance';
            $usesUnit = in_array($view, ['habit', 'habits'], true) || ($selected->count() === 1 && in_array($view, ['behavior', 'trends'], true));
            $ids = $selected->pluck('id')->all();
            $targets = ($usesPeriods || $usesUnit) && $ids !== [] ? $this->history->targets($ids) : collect();
            $lifecycle = $usesPeriods && $ids !== [] ? $this->history->lifecycle($ids) : collect();
            $units = [];
            foreach ($ids as $id) {
                $units[$id] = $usesUnit ? TargetTimeline::at($targets->get($id), $at)->current->unit : null;
            }

            $periods = $this->performance->periodsInRange(
                $selected, $targets, $lifecycle, $zones, $this->calendar->mergeIntervals($segments), $at, $view !== 'heatmap',
            );
            $progress = $this->performance->evaluate($periods, $at);
            $data = match ($view) {
                'trends' => $this->trends($user, $units, $segments, $progress, $range->current, $input['bucket'] ?? 'day'),
                'behavior' => $this->behavior($user, $units, $segments),
                'heatmap' => $mode === 'performance'
                    ? $this->performanceHeatmap($periods, $at)
                    : $this->activityHeatmap($user, $units, $segments, $range->current),
                'overview', 'comparison', 'habit', 'habits' => $this->metrics($view, $user, $units, $segments, $progress),
            };
            if ($view === 'comparison') {
                $previous = null;
                if ($range->previous !== null) {
                    $priorSegments = iterator_to_array($this->calendar->offsets($zones, $window, $range->previous->from, $range->previous->until), false);
                    $priorPeriods = $this->performance->periodsInRange(
                        $selected, $targets, $lifecycle, $zones, $this->calendar->mergeIntervals($priorSegments), $at, true,
                    );
                    $previous = $this->metrics('overview', $user, $units, $priorSegments, $this->performance->evaluate($priorPeriods, $at));
                }
                $data = $this->comparison($data, $previous);
            }

            return new AnalyticsReport($data, $range->current, $at, $currentZone->timezone, ! in_array($view, ['heatmap', 'behavior'], true));
        });
    }

    private function selectHabits(User $user, int|string|null $id, bool $includeArchived, CarbonImmutable $at): Collection
    {
        if ($id !== null) {
            $habit = $this->habits->owned($user, $id);

            return $includeArchived || $habit->status === 'active' ? collect([$habit]) : collect();
        }

        return $this->habits->ordered($user, ['status' => $includeArchived ? 'all' : 'active'], $at)->get();
    }

    private function observedDates(array $zones, PeriodBounds $window): PeriodBounds
    {
        $from = $until = null;
        foreach ($this->calendar->offsets($zones, $window) as [$bounds, $offset]) {
            $first = $bounds->from->addSeconds($offset)->startOfDay();
            $last = $bounds->until->subMicrosecond()->addSeconds($offset)->startOfDay()->addDay();
            $from = $from === null ? $first : min($from, $first);
            $until = $until === null ? $last : max($until, $last);
        }

        return new PeriodBounds($from, $until);
    }

    private function metrics(string $view, User $user, array $units, array $segments, iterable $progress): array
    {
        $activity = collect($this->query->activity($user, $units, $segments, 'habit'))->keyBy('habit_id');
        $metrics = [];
        foreach ($units as $id => $unit) {
            $metrics[$id] = new PeriodMetrics;
        }
        foreach ($progress as [$id, $period]) {
            $metrics[$id]->add($period);
        }

        if ($view === 'habits' || $view === 'habit') {
            $rows = [];
            foreach ($units as $id => $unit) {
                $record = $activity->get($id);
                $habit = $metrics[$id];
                $rows[] = [
                    'habit_id' => $id,
                    'unit' => $unit,
                    'total_amount' => $record->amount ?? '0.000',
                    'total_entries' => (int) ($record->entry_count ?? 0),
                    'eligible_periods' => $habit->eligible,
                    'participated_periods' => $habit->participated,
                    'completed_periods' => $habit->completed,
                    ...$habit->rates(),
                ];
            }

            return $view === 'habit' ? $rows[0] : $rows;
        }

        return [
            ...PeriodMetrics::equalWeightRates($metrics),
            'total_entries' => (int) $activity->sum('entry_count'),
            'targets_achieved' => array_sum(array_map(fn (PeriodMetrics $habit): int => $habit->completed, $metrics)),
            'habits_analyzed' => count($metrics),
            'habits_with_sufficient_data' => count(array_filter($metrics, fn (PeriodMetrics $habit): bool => $habit->eligible > 0)),
        ];
    }

    private function comparison(array $current, ?array $previous): array
    {
        $data = [];
        foreach (['participation_rate', 'completion_rate', 'average_normalized_progress'] as $rate) {
            $prior = $previous[$rate] ?? null;
            $data[$rate] = [
                'current' => $current[$rate],
                'previous' => $prior,
                'change_percentage_points' => $prior === null ? null : $current[$rate]?->minus($prior),
            ];
        }
        $priorEntries = $previous['total_entries'] ?? null;
        if ($priorEntries === 0 && $previous['habits_with_sufficient_data'] === 0) {
            $priorEntries = null;
        }
        $data['total_entries'] = [
            'current' => $current['total_entries'],
            'previous' => $priorEntries,
            'change' => $priorEntries === null ? null : $current['total_entries'] - $priorEntries,
        ];

        return $data;
    }

    private function trends(User $user, array $units, array $segments, iterable $progress, PeriodBounds $range, string $bucket): array
    {
        $buckets = $this->buckets($range, $bucket);
        $activity = collect($this->query->activity($user, $units, $segments, $bucket))->keyBy('date');
        $metrics = [];
        foreach ($progress as [$id, $result]) {
            $period = $result->period;
            $lastDate = $period->timezone->rules->localTime($period->bounds->until->subMicrosecond());
            $key = $this->bucketStart($lastDate, $bucket)->toDateString();
            $metrics[$key][$id] ??= new PeriodMetrics;
            $metrics[$key][$id]->add($result);
        }

        $data = [];
        $unit = count($units) === 1 ? reset($units) : null;
        foreach ($buckets as $key => $bounds) {
            $record = $activity->get($key);
            $data[] = [
                'from' => $bounds->from->toDateString(),
                'to' => $bounds->until->subDay()->toDateString(),
                ...PeriodMetrics::equalWeightRates($metrics[$key] ?? []),
                'total_entries' => (int) ($record->entry_count ?? 0),
                'total_amount' => $unit === null ? null : ($record->amount ?? '0.000'),
                'unit' => $unit,
            ];
        }

        return $data;
    }

    private function activityHeatmap(User $user, array $units, array $segments, PeriodBounds $range): array
    {
        $days = $this->buckets($range, 'day');
        $counts = collect($this->query->activity($user, $units, $segments, 'day'))->pluck('entry_count', 'date');
        $data = [];
        foreach (array_keys($days) as $day) {
            $data[] = ['date' => $day, 'entry_count' => (int) $counts->get($day, 0)];
        }

        return $data;
    }

    private function performanceHeatmap(iterable $periods, CarbonImmutable $at): array
    {
        $cells = [];
        foreach ($periods as $period) {
            $this->checkLimit(count($cells));
            $cells[] = $period;
        }

        $data = [];
        foreach ($this->performance->evaluate($cells, $at) as [, $result]) {
            $period = $result->period;
            $data[] = [
                'period' => $period->target->frequency->value,
                'starts_at' => $period->bounds->from->toISOString(),
                'ends_at' => $period->bounds->until->toISOString(),
                'percentage' => $result->normalizedPercentage,
                'eligible' => $period->isEligible(),
                'state' => $period->state->value,
            ];
        }

        return $data;
    }

    private function behavior(User $user, array $units, array $segments): array
    {
        $unit = count($units) === 1 ? reset($units) : null;
        $counts = ['time_of_day' => array_fill(0, 24, 0), 'day_of_week' => array_fill(1, 7, 0)];
        $amounts = [];
        foreach ($this->query->activity($user, $units, $segments, 'behavior') as $row) {
            foreach (['time_of_day' => $row->hour, 'day_of_week' => $row->weekday] as $group => $key) {
                $counts[$group][$key] += (int) $row->entry_count;
                if ($unit !== null) {
                    $amounts[$group][$key] = ($amounts[$group][$key] ?? BigDecimal::of('0.000'))->plus($row->amount);
                }
            }
        }

        $weekdays = [1 => 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday'];
        $data = ['unit' => $unit];
        foreach ($counts as $group => $groupCounts) {
            $data[$group] = [];
            foreach ($groupCounts as $key => $count) {
                $data[$group][] = [
                    'label' => $group === 'time_of_day' ? sprintf('%02d:00', $key) : $weekdays[$key],
                    'entry_count' => $count,
                    'amount' => $unit === null ? null : (string) ($amounts[$group][$key] ?? '0.000'),
                ];
            }
        }

        return $data;
    }

    /** @return array<string, PeriodBounds> */
    private function buckets(PeriodBounds $range, string $bucket): array
    {
        $buckets = [];
        $start = $this->bucketStart($range->from, $bucket);
        while ($start->lessThan($range->until)) {
            $this->checkLimit(count($buckets));
            $next = match ($bucket) {
                'day' => $start->addDay(),
                'week' => $start->addWeek(),
                'month' => $start->addMonth(),
            };
            $buckets[$start->toDateString()] = new PeriodBounds(max($start, $range->from), min($next, $range->until));
            $start = $next;
        }

        return $buckets;
    }

    private function bucketStart(CarbonImmutable $date, string $bucket): CarbonImmutable
    {
        return match ($bucket) {
            'day' => $date->startOfDay(),
            'week' => $date->startOfWeek(CarbonImmutable::MONDAY),
            'month' => $date->startOfMonth(),
        };
    }

    private function checkLimit(int $size): void
    {
        if ($size >= self::MAX_CELLS) {
            throw new ApiProblem(422, 'INVALID_DATE_RANGE', 'Choose a range and bucket that return at most 366 chart cells.');
        }
    }
}
