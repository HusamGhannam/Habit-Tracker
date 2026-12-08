<?php

namespace App\Services;

use App\DTOs\CreatedHabit;
use App\DTOs\HabitDefinition;
use App\DTOs\HabitPerformance;
use App\DTOs\TargetSchedule;
use App\DTOs\TargetTimeline;
use App\Exceptions\ApiProblem;
use App\Models\Habit;
use App\Models\HabitStatusHistory;
use App\Models\User;
use App\Queries\HabitQuery;
use Carbon\CarbonImmutable;
use Illuminate\Database\Eloquent\ModelNotFoundException;
use Illuminate\Support\Collection;
use Illuminate\Support\Facades\DB;
use Illuminate\Validation\ValidationException;

final class HabitService
{
    private const CREATE_OPERATION = 'POST /api/v1/habits';

    public function __construct(
        private HabitQuery $habits,
        private TargetService $targets,
        private IdempotencyService $idempotency,
        private PerformanceService $performance,
        private ReadSnapshot $snapshot,
    ) {}

    public function create(User $actor, string $key, array $input): CreatedHabit
    {
        $hash = $this->idempotency->fingerprint(self::CREATE_OPERATION, $input);

        return DB::transaction(function () use ($actor, $key, $hash, $input): CreatedHabit {
            $user = $this->lockUser($actor);
            $at = CarbonImmutable::now('UTC');
            $replay = $this->idempotency->replay($user, $key, $hash, $at);

            if ($replay !== null) {
                try {
                    $habit = $this->habits->owned($user, $replay->resource_id, lock: true);
                } catch (ModelNotFoundException) {
                    throw new ApiProblem(410, 'PROCESSED_RESOURCE_DELETED', 'The habit created by this request was removed.');
                }

                return new CreatedHabit($this->habits->definition($habit, $at), true);
            }

            $habit = new Habit;
            $habit->forceFill([
                ...Collection::make($input)->only(['name', 'description', 'motivation', 'unit', 'allows_decimal', 'icon', 'color'])->all(),
                'status' => 'active',
                'display_order' => $this->nextOrder($user),
                'start_at' => $at,
            ]);
            $user->habits()->save($habit);
            $habit->refresh();
            $this->targets->initial($habit, $input['target']);
            $this->appendStatus($habit, 'active', $at);
            $this->incrementUserVersion($user);
            $this->idempotency->record($user, $key, $hash, self::CREATE_OPERATION, 'habit', $habit->id, $at);

            return new CreatedHabit($this->habits->definition($habit, $at), false);
        });
    }

    /** @return Collection<int, HabitDefinition> */
    public function list(User $actor, array $filters): Collection
    {
        return $this->snapshot->forUser($actor, function (CarbonImmutable $at) use ($actor, $filters): Collection {
            if (! isset($filters['completion'])) {
                return $this->habits->list($actor, $filters, $at);
            }

            $habits = $this->habits->ordered($actor, $filters, $at)->get();
            $completed = $filters['completion'] === 'completed';

            return $this->performance->batch($actor, $habits, $at, withHistory: false)
                ->filter(fn (HabitPerformance $result) => $result->summary->progress?->achieved() === $completed)
                ->map(fn (HabitPerformance $result) => $result->definition)->values();
        });
    }

    public function update(User $actor, string $id, int $version, array $input): HabitDefinition
    {
        return DB::transaction(function () use ($actor, $id, $version, $input): HabitDefinition {
            $user = $this->lockUser($actor);
            $habit = $this->habits->owned($user, $id, lock: true);
            $this->requireVersion($habit->version, $version);
            $at = CarbonImmutable::now('UTC');

            $habit->forceFill(Collection::make($input)->only(['name', 'description', 'motivation', 'icon', 'color'])->all());
            $measurement = Collection::make($input)->only(['unit', 'allows_decimal'])->all();
            $scheduled = false;

            if ($measurement !== []) {
                $timeline = $this->habits->timeline($habit, $at, lock: true);
                if ($habit->unit_locked_at !== null) {
                    if (($measurement['unit'] ?? $timeline->current->unit) !== $timeline->current->unit
                        || ($measurement['allows_decimal'] ?? $timeline->current->allows_decimal) !== $timeline->current->allows_decimal) {
                        throw new ApiProblem(409, 'UNIT_LOCKED', 'The first entry permanently locked this measurement unit.');
                    }
                } else {
                    $scheduled = $this->targets->schedule($user, $habit, $timeline, $measurement, $at);
                }
            }

            if ($habit->isDirty() || $scheduled) {
                $habit->version++;
                $habit->save();
            }

            return $this->habits->definition($habit, $at);
        });
    }

    public function setStatus(User $actor, string $id, int $version, string $status): HabitDefinition
    {
        return DB::transaction(function () use ($actor, $id, $version, $status): HabitDefinition {
            $user = $this->lockUser($actor);
            $habit = $this->habits->owned($user, $id, lock: true);
            $this->requireVersion($habit->version, $version);
            $at = CarbonImmutable::now('UTC');

            if ($habit->status !== $status) {
                $lastStatus = $habit->statusHistory()->orderByDesc('effective_at')->firstOrFail();
                if ($lastStatus->effective_at->greaterThanOrEqualTo($at)) {
                    throw new ApiProblem(409, 'STATUS_TIME_CONFLICT', 'A status change already exists at or after this instant. Retry the request.');
                }

                if ($status === 'active') {
                    $habit->display_order = $this->nextOrder($user);
                }
                $habit->status = $status;
                $habit->version++;
                $habit->save();
                $this->appendStatus($habit, $status, $at);
                $this->incrementUserVersion($user);
            }

            return $this->habits->definition($habit, $at);
        });
    }

    public function reorder(User $actor, int $version, array $ids): array
    {
        return DB::transaction(function () use ($actor, $version, $ids): array {
            $user = $this->lockUser($actor);
            if ($user->habits()->whereIn('id', $ids)->count() !== count($ids)) {
                throw new ApiProblem(404, 'RESOURCE_NOT_FOUND', 'A requested habit was not found.');
            }
            $this->requireVersion($user->version, $version);

            $active = $user->habits()->where('status', 'active')->orderBy('id')->lockForUpdate()->get();
            if (count($ids) !== $active->count() || array_diff($ids, $active->modelKeys()) !== []) {
                throw ValidationException::withMessages(['habit_ids' => 'Include every active habit exactly once.']);
            }

            if ($active->sortBy([['display_order', 'asc'], ['id', 'asc']])->values()->modelKeys() !== $ids) {
                $byId = $active->keyBy('id');
                foreach ($ids as $position => $id) {
                    $habit = $byId[$id];
                    if ($habit->display_order !== $position) {
                        $habit->display_order = $position;
                        $habit->version++;
                        $habit->save();
                    }
                }
                $this->incrementUserVersion($user);
            }

            return ['habit_ids' => $ids, 'version' => $user->version];
        });
    }

    public function statusHistory(User $actor, string $id): Collection
    {
        return $this->habits->owned($actor, $id)->statusHistory()->orderBy('effective_at')->get();
    }

    public function targetHistory(User $actor, string $id): TargetTimeline
    {
        return DB::transaction(function () use ($actor, $id): TargetTimeline {
            $user = User::query()->sharedLock()->findOrFail($actor->id);

            return $this->habits->timeline($this->habits->owned($user, $id), CarbonImmutable::now('UTC'), includeHistory: true);
        });
    }

    public function scheduleTarget(User $actor, string $id, int $version, array $input): TargetSchedule
    {
        return DB::transaction(function () use ($actor, $id, $version, $input): TargetSchedule {
            $user = $this->lockUser($actor);
            $habit = $this->habits->owned($user, $id, lock: true);
            $this->requireVersion($habit->version, $version);
            $at = CarbonImmutable::now('UTC');

            if ($this->targets->schedule($user, $habit, $this->habits->timeline($habit, $at, lock: true), $input, $at)) {
                $habit->version++;
                $habit->save();
            }

            return $this->targets->result($user, $habit, $at);
        });
    }

    private function lockUser(User $actor): User
    {
        return User::query()->lockForUpdate()->findOrFail($actor->id);
    }

    private function requireVersion(int $current, int $submitted): void
    {
        if ($current !== $submitted) {
            throw new ApiProblem(409, 'VERSION_CONFLICT', 'The resource changed. Reload it and try again.');
        }
    }

    private function nextOrder(User $user): int
    {
        $last = $user->habits()->where('status', 'active')->max('display_order');

        return $last === null ? 0 : $last + 1;
    }

    private function incrementUserVersion(User $user): void
    {
        $user->version++;
        $user->save();
    }

    private function appendStatus(Habit $habit, string $status, CarbonImmutable $at): void
    {
        $event = new HabitStatusHistory;
        $event->status = $status;
        $event->effective_at = $at;
        $habit->statusHistory()->save($event);
    }
}
