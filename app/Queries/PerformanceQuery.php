<?php

namespace App\Queries;

use App\DTOs\HabitPeriod;
use App\Models\HabitStatusHistory;
use App\Models\HabitTarget;
use Carbon\CarbonImmutable;
use Illuminate\Support\Collection;
use Illuminate\Support\Facades\DB;

final class PerformanceQuery
{
    public function targets(array $habitIds): Collection
    {
        return HabitTarget::query()->whereIn('habit_id', $habitIds)
            ->orderBy('habit_id')->orderBy('effective_from')->get()->groupBy('habit_id');
    }

    public function lifecycle(array $habitIds): Collection
    {
        return HabitStatusHistory::query()->whereIn('habit_id', $habitIds)
            ->orderBy('habit_id')->orderBy('effective_at')->get()->groupBy('habit_id');
    }

    /** @param list<HabitPeriod> $periods
     * @return list<string> Exact totals in period order.
     */
    public function totals(array $periods, CarbonImmutable $at): array
    {
        $bounds = [];
        foreach ($periods as $index => $item) {
            $bounds[] = [
                'position' => $index,
                'habit_id' => $item->habitId,
                'starts_at' => $item->period->bounds->from->format('Y-m-d H:i:s.uP'),
                'ends_at' => $item->period->bounds->until->format('Y-m-d H:i:s.uP'),
            ];
        }

        $rows = DB::select(<<<'SQL'
            SELECT COALESCE(activity.total, 0)::text AS total
            FROM jsonb_to_recordset(CAST(? AS jsonb))
                AS span(position integer, habit_id bigint, starts_at timestamptz, ends_at timestamptz)
            LEFT JOIN LATERAL (
                SELECT SUM(amount) AS total
                FROM habit_entries
                WHERE habit_id = span.habit_id
                  AND performed_at >= span.starts_at
                  AND performed_at < span.ends_at
                  AND performed_at <= ?
            ) AS activity ON true
            ORDER BY span.position
            SQL, [json_encode($bounds, JSON_THROW_ON_ERROR), $at->format('Y-m-d H:i:s.uP')]);

        return array_map(fn (object $row): string => $row->total, $rows);
    }
}
