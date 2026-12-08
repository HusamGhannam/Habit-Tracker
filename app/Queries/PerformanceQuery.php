<?php

namespace App\Queries;

use App\Domain\Periods\TrackingPeriod;
use App\Models\Habit;
use App\Models\User;
use Carbon\CarbonImmutable;
use Illuminate\Support\Collection;
use Illuminate\Support\Facades\DB;

final class PerformanceQuery
{
    public function timezones(User $user, Habit $habit, CarbonImmutable $at): Collection
    {
        return $user->timezoneHistory()
            ->where('effective_from', '<=', $at->format('Y-m-d H:i:s.uP'))
            ->where(fn ($end) => $end->whereNull('effective_until')
                ->orWhere('effective_until', '>', $habit->start_at->format('Y-m-d H:i:s.uP')))
            ->orderBy('effective_from')
            ->get();
    }

    /**
     * @param  list<TrackingPeriod>  $periods
     * @return list<string> Exact totals in period order.
     */
    public function totals(Habit $habit, array $periods, CarbonImmutable $at): array
    {
        $bounds = [];
        foreach ($periods as $index => $period) {
            $bounds[] = [
                'position' => $index,
                'starts_at' => $period->bounds->from->format('Y-m-d H:i:s.uP'),
                'ends_at' => $period->bounds->until->format('Y-m-d H:i:s.uP'),
            ];
        }

        $rows = DB::select(<<<'SQL'
            SELECT COALESCE(activity.total, 0)::text AS total
            FROM jsonb_to_recordset(CAST(? AS jsonb)) AS span(position integer, starts_at timestamptz, ends_at timestamptz)
            LEFT JOIN LATERAL (
                SELECT SUM(amount) AS total
                FROM habit_entries
                WHERE habit_id = ?
                  AND performed_at >= span.starts_at
                  AND performed_at < span.ends_at
                  AND performed_at <= ?
            ) AS activity ON true
            ORDER BY span.position
            SQL, [json_encode($bounds, JSON_THROW_ON_ERROR), $habit->id, $at->format('Y-m-d H:i:s.uP')]);

        return array_map(fn (object $row): string => $row->total, $rows);
    }
}
