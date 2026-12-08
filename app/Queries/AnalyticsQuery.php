<?php

namespace App\Queries;

use App\Domain\Periods\PeriodBounds;
use App\Models\User;
use Illuminate\Support\Facades\DB;

final class AnalyticsQuery
{
    /**
     * @param  array<int, ?string>  $units  Selected habit IDs and the unit to sum, if requested.
     * @param  list<array{PeriodBounds, int}>  $segments  Disjoint UTC spans with archived offsets in seconds.
     * @return list<object>
     */
    public function activity(User $user, array $units, array $segments, string $group): array
    {
        if ($units === [] || $segments === []) {
            return [];
        }

        $habits = [];
        foreach ($units as $id => $unit) {
            $habits[] = ['habit_id' => $id, 'unit' => $unit];
        }
        $spans = [];
        foreach ($segments as [$bounds, $offset]) {
            $spans[] = [
                'starts_at' => $bounds->from->format('Y-m-d H:i:s.uP'),
                'ends_at' => $bounds->until->format('Y-m-d H:i:s.uP'),
                'offset_seconds' => $offset,
            ];
        }

        $local = "(entries.performed_at AT TIME ZONE 'UTC') + make_interval(secs => spans.offset_seconds)";
        [$keys, $groupBy] = match ($group) {
            'habit' => ['entries.habit_id,', '1'],
            'day', 'week', 'month' => ["date_trunc('$group', $local)::date AS date,", '1'],
            'behavior' => ["extract(isodow FROM $local)::integer AS weekday, extract(hour FROM $local)::integer AS hour,", '1, 2'],
        };

        $amount = "'0.000'";
        $targetJoin = '';
        if (array_filter($units, fn (?string $unit): bool => $unit !== null) !== []) {
            // Target intervals cannot overlap for a habit, so this join preserves the entry count.
            $amount = 'COALESCE(SUM(entries.amount) FILTER (WHERE targets.id IS NOT NULL), 0.000)::text';
            $targetJoin = <<<'SQL'
                LEFT JOIN habit_targets AS targets ON targets.habit_id = entries.habit_id AND targets.unit = scope.unit
                  AND targets.effective_from <= entries.performed_at
                  AND (targets.effective_until IS NULL OR targets.effective_until > entries.performed_at)
                SQL;
        }

        return DB::select(<<<SQL
            SELECT $keys count(*) AS entry_count, $amount AS amount
            FROM jsonb_to_recordset(CAST(? AS jsonb)) AS scope(habit_id bigint, unit text)
            JOIN habits ON habits.id = scope.habit_id AND habits.user_id = ?
            JOIN habit_entries AS entries ON entries.habit_id = habits.id
            JOIN jsonb_to_recordset(CAST(? AS jsonb)) AS spans(starts_at timestamptz, ends_at timestamptz, offset_seconds integer)
              ON entries.performed_at >= spans.starts_at AND entries.performed_at < spans.ends_at
            $targetJoin
            GROUP BY $groupBy
            SQL, [json_encode($habits, JSON_THROW_ON_ERROR), $user->getKey(), json_encode($spans, JSON_THROW_ON_ERROR)]);
    }
}
