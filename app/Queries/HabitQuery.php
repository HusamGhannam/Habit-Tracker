<?php

namespace App\Queries;

use App\DTOs\HabitDefinition;
use App\DTOs\TargetTimeline;
use App\Exceptions\ApiProblem;
use App\Models\Habit;
use App\Models\User;
use Carbon\CarbonImmutable;
use Illuminate\Database\Eloquent\Relations\HasMany;
use Illuminate\Support\Collection;

final class HabitQuery
{
    public function owned(User $user, int|string $id, bool $lock = false): Habit
    {
        $id = filter_var($id, FILTER_VALIDATE_INT, ['options' => ['min_range' => 1]]);
        if ($id === false) {
            throw new ApiProblem(404, 'RESOURCE_NOT_FOUND', 'The requested habit was not found.');
        }

        $query = $user->habits()->whereKey($id);
        if ($lock) {
            $query->lockForUpdate();
        }

        return $query->firstOrFail();
    }

    /** @return Collection<int, HabitDefinition> */
    public function list(User $user, array $filters, CarbonImmutable $at): Collection
    {
        return $this->ordered($user, $filters, $at)
            ->with(['targets' => fn (HasMany $targets) => $this->liveTargets($targets, $at)])
            ->get()
            ->map(fn (Habit $habit) => new HabitDefinition($habit, TargetTimeline::at($habit->targets, $at)));
    }

    public function ordered(User $user, array $filters, CarbonImmutable $at): HasMany
    {
        $instant = $at->format('Y-m-d H:i:s.uP');
        $query = $user->habits();
        $status = $filters['status'] ?? 'active';

        if ($status !== 'all') {
            $query->where('habits.status', $status);
        }
        if (isset($filters['period'])) {
            $query->whereHas('targets', fn ($target) => $target->where('period', $filters['period'])
                ->where('effective_from', '<=', $instant)
                ->where(fn ($end) => $end->whereNull('effective_until')->orWhere('effective_until', '>', $instant)));
        }
        if (isset($filters['search'])) {
            $pattern = '%'.addcslashes($filters['search'], '\\%_').'%';
            $query->where('habits.name', 'ilike', $pattern);
        }

        $sort = match ($filters['sort'] ?? 'display_order') {
            'name' => 'name',
            'created_at' => 'created_at',
            default => 'display_order',
        };

        return $query->orderBy($sort)->orderBy('id');
    }

    public function definition(Habit $habit, CarbonImmutable $at): HabitDefinition
    {
        return new HabitDefinition($habit, $this->timeline($habit, $at));
    }

    public function timeline(Habit $habit, CarbonImmutable $at, bool $includeHistory = false, bool $lock = false): TargetTimeline
    {
        $query = $habit->targets()->orderBy('effective_from');
        if (! $includeHistory) {
            $this->liveTargets($query, $at);
        }
        if ($lock) {
            $query->lockForUpdate();
        }

        return TargetTimeline::at($query->get(), $at);
    }

    private function liveTargets(HasMany $query, CarbonImmutable $at): HasMany
    {
        $instant = $at->format('Y-m-d H:i:s.uP');

        return $query->where(fn ($target) => $target->whereNull('effective_until')->orWhere('effective_until', '>', $instant));
    }
}
