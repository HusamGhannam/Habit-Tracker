<?php

namespace App\Queries;

use App\DTOs\EntryCursor;
use App\Models\HabitEntry;
use App\Models\User;
use Carbon\CarbonImmutable;
use Illuminate\Database\Eloquent\ModelNotFoundException;
use Illuminate\Support\Collection;
use Illuminate\Support\Facades\DB;

final class EntryQuery
{
    public function owned(User $user, int|string $id): HabitEntry
    {
        $key = filter_var($id, FILTER_VALIDATE_INT, ['options' => ['min_range' => 1]]);
        if ($key === false) {
            throw (new ModelNotFoundException)->setModel(HabitEntry::class);
        }

        return HabitEntry::query()->whereKey($key)
            ->whereHas('habit', fn ($habit) => $habit->where('user_id', $user->id))
            ->firstOrFail();
    }

    public function history(
        User $user,
        CarbonImmutable $at,
        ?int $habitId,
        bool $includeArchived,
        string $sort,
        ?array $ranges,
        ?EntryCursor $cursor,
        int $limit,
    ): Collection {
        $query = HabitEntry::query()
            ->select('habit_entries.*', 'habits.name as habit_name')
            ->addSelect(['unit' => DB::table('habit_targets')->select('unit')
                ->whereColumn('habit_targets.habit_id', 'habit_entries.habit_id')
                ->whereColumn('habit_targets.effective_from', '<=', 'habit_entries.performed_at')
                ->where(fn ($end) => $end->whereNull('habit_targets.effective_until')
                    ->orWhereColumn('habit_targets.effective_until', '>', 'habit_entries.performed_at'))])
            ->join('habits', 'habits.id', '=', 'habit_entries.habit_id')
            ->where('habits.user_id', $user->id)
            ->where('habit_entries.performed_at', '<=', $at->format('Y-m-d H:i:s.uP'));

        if ($habitId !== null) {
            $query->where('habit_entries.habit_id', $habitId);
        }
        if (! $includeArchived) {
            $query->where('habits.status', 'active');
        }
        if ($ranges !== null) {
            $query->where(function ($where) use ($ranges): void {
                foreach ($ranges as $range) {
                    $where->orWhere(fn ($span) => $span
                        ->where('habit_entries.performed_at', '>=', $range->from->format('Y-m-d H:i:s.uP'))
                        ->where('habit_entries.performed_at', '<', $range->until->format('Y-m-d H:i:s.uP')));
                }
            });
        }

        $direction = $sort === 'oldest' ? 'asc' : 'desc';
        if ($cursor !== null) {
            $operator = $direction === 'asc' ? '>' : '<';
            $query->whereRaw("(habit_entries.performed_at, habit_entries.id) {$operator} (?, ?)", [
                $cursor->performedAt->format('Y-m-d H:i:s.uP'), $cursor->id,
            ]);
        }

        return $query->orderBy('habit_entries.performed_at', $direction)->orderBy('habit_entries.id', $direction)
            ->limit($limit)->get();
    }
}
