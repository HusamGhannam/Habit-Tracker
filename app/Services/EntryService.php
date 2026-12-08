<?php

namespace App\Services;

use App\Domain\Activity\PerformedInstant;
use App\Domain\Measurement\MeasurementRules;
use App\DTOs\EntryCreation;
use App\DTOs\EntryRevision;
use App\Exceptions\ApiProblem;
use App\Models\Habit;
use App\Models\HabitEntry;
use App\Models\HabitTarget;
use App\Models\User;
use App\Queries\EntryQuery;
use App\Queries\HabitQuery;
use Carbon\CarbonImmutable;
use Closure;
use Illuminate\Database\QueryException;
use Illuminate\Support\Facades\DB;
use Illuminate\Validation\ValidationException;
use InvalidArgumentException;
use RuntimeException;
use SensitiveParameter;

final class EntryService
{
    public function __construct(
        private HabitQuery $habits,
        private EntryQuery $entries,
        private IdempotencyService $idempotency,
        private MeasurementRules $measurement,
    ) {}

    public function create(User $actor, string $habitId, string $key, #[SensitiveParameter] array $input): EntryCreation
    {
        return $this->write(function () use ($actor, $habitId, $key, $input): EntryCreation {
            $user = User::query()->lockForUpdate()->findOrFail($actor->id);
            // Confirm path ownership before consulting the key, without taking a habit lock yet.
            $owned = $this->habits->owned($user, $habitId);
            $at = CarbonImmutable::now('UTC');
            $operation = "POST /api/v1/habits/{$owned->id}/entries";
            $hash = $this->idempotency->fingerprint($operation, $input);

            $replay = $this->idempotency->replay($user, $key, $hash, $at);
            $habit = $this->habits->owned($user, $owned->id, lock: true);
            if ($replay !== null) {
                $entry = $habit->entries()->whereKey($replay->resource_id)->first();
                if ($entry === null) {
                    throw new ApiProblem(410, 'PROCESSED_RESOURCE_DELETED', 'The entry created by this request was removed.');
                }

                return new EntryCreation($entry, true);
            }

            $this->requireActive($habit);
            $performedAt = array_key_exists('performed_at', $input) ? PerformedInstant::parse($input['performed_at']) : $at;
            $historicalTarget = $this->historicalTarget($habit, $performedAt, $at);
            $amount = $this->amount($input['amount'], $historicalTarget);

            $entry = new HabitEntry;
            $entry->forceFill([
                'amount' => $amount,
                'performed_at' => $performedAt,
                'note' => $input['note'] ?? null,
                'version' => 1,
                'created_at' => $at,
                'updated_at' => $at,
            ]);
            $habit->entries()->save($entry);
            $this->lockMeasurement($habit, $at);
            $this->idempotency->record($user, $key, $hash, $operation, 'habit_entry', $entry->id, $at);

            return new EntryCreation($entry, false);
        });
    }

    public function update(User $actor, string $id, int $version, #[SensitiveParameter] array $input): HabitEntry
    {
        return $this->write(function () use ($actor, $id, $version, $input): HabitEntry {
            [$habit, $entry] = $this->lockEntry($actor, $id);
            $this->requireActive($habit);
            if ($entry->version !== $version) {
                throw new ApiProblem(409, 'VERSION_CONFLICT', 'The entry changed. Reload it and try again.');
            }

            $at = CarbonImmutable::now('UTC');
            $performedAt = array_key_exists('performed_at', $input) ? PerformedInstant::parse($input['performed_at']) : $entry->performed_at;
            $target = $this->historicalTarget($habit, $performedAt, $at);
            $entry->amount = $this->amount($input['amount'] ?? $entry->amount, $target);
            $entry->performed_at = $performedAt;

            if (array_key_exists('note', $input)) {
                $entry->note = $input['note'];
            }
            if ($entry->isDirty()) {
                $entry->version++;
                $entry->updated_at = $at;
                $entry->save();
            }

            return $entry;
        });
    }

    public function delete(User $actor, string $id, ?string $ifMatch): HabitEntry
    {
        return $this->write(function () use ($actor, $id, $ifMatch): HabitEntry {
            [$habit, $entry] = $this->lockEntry($actor, $id);
            $this->requireActive($habit);

            if ($ifMatch === null) {
                throw new ApiProblem(428, 'VERSION_REQUIRED', 'The entry ETag is required in If-Match.');
            }
            if (! EntryRevision::matches($entry, $ifMatch)) {
                throw new ApiProblem(412, 'PRECONDITION_FAILED', 'The entry changed. Retrieve its current ETag and try again.');
            }

            $entry->delete();

            return $entry;
        });
    }

    private function lockEntry(User $actor, string $id): array
    {
        $user = User::query()->lockForUpdate()->findOrFail($actor->id);
        $located = $this->entries->owned($user, $id);
        $habit = $this->habits->owned($user, $located->habit_id, lock: true);

        return [$habit, $habit->entries()->whereKey($located->id)->lockForUpdate()->firstOrFail()];
    }

    private function requireActive(Habit $habit): void
    {
        if ($habit->status !== 'active') {
            throw new ApiProblem(409, 'HABIT_ARCHIVED', 'Restore this habit before changing its entries.');
        }
    }

    private function historicalTarget(Habit $habit, CarbonImmutable $performedAt, CarbonImmutable $at): HabitTarget
    {
        if ($performedAt->greaterThan($at)) {
            throw new ApiProblem(422, 'FUTURE_ACTIVITY', 'Activity cannot be performed in the future.');
        }
        if ($performedAt->lessThan($habit->start_at)) {
            throw new ApiProblem(422, 'ACTIVITY_BEFORE_HABIT_START', 'Activity cannot precede the habit start.');
        }

        $instant = $performedAt->format('Y-m-d H:i:s.uP');
        $status = $habit->statusHistory()->where('effective_at', '<=', $instant)->orderByDesc('effective_at')->first();
        if ($status === null) {
            throw new RuntimeException('The habit lifecycle does not cover the requested instant.');
        }
        if ($status->status !== 'active') {
            throw new ApiProblem(422, 'ACTIVITY_DURING_ARCHIVAL', 'Activity cannot fall inside an archived interval.');
        }

        return $habit->targets()->where('effective_from', '<=', $instant)
            ->where(fn ($query) => $query->whereNull('effective_until')->orWhere('effective_until', '>', $instant))
            ->sole();
    }

    private function amount(string $value, HabitTarget $target): string
    {
        try {
            return $this->measurement->amount($value, $target->allows_decimal);
        } catch (InvalidArgumentException $exception) {
            if (preg_match(MeasurementRules::AMOUNT_PATTERN, $value) && ! $target->allows_decimal
                && str_contains($value, '.') && rtrim(explode('.', $value, 2)[1], '0') !== '') {
                throw new ApiProblem(422, 'INVALID_AMOUNT_PRECISION', $exception->getMessage());
            }

            throw ValidationException::withMessages(['amount' => $exception->getMessage()]);
        }
    }

    private function lockMeasurement(Habit $habit, CarbonImmutable $at): void
    {
        if ($habit->unit_locked_at !== null) {
            return;
        }

        $timeline = $this->habits->timeline($habit, $at, lock: true);
        $current = $timeline->current;
        $pending = $timeline->pending;
        $habit->unit = $current->unit;
        $habit->allows_decimal = $current->allows_decimal;
        $habit->unit_locked_at = $at;
        $habit->version++;
        $habit->save();

        if ($pending === null || ($current->unit === $pending->unit && $current->allows_decimal === $pending->allows_decimal)) {
            return;
        }

        // Strip the pending measurement change. Keep its amount if it fits the locked precision.
        $pending->unit = $current->unit;
        $pending->allows_decimal = $current->allows_decimal;
        try {
            $pending->target_amount = $this->measurement->amount($pending->target_amount, $current->allows_decimal);
        } catch (InvalidArgumentException) {
            $pending->target_amount = $current->target_amount;
        }

        if ($pending->period === $current->period && $pending->target_amount === $current->target_amount) {
            $pending->delete();
            $current->effective_until = null;
            $current->save();
        } else {
            $pending->save();
        }
    }

    private function write(Closure $mutation): mixed
    {
        try {
            return DB::transaction($mutation);
        } catch (QueryException $exception) {
            // Query exceptions can interpolate private note text into SQL diagnostics.
            throw new RuntimeException('An entry database operation failed (SQLSTATE '.$exception->getCode().').');
        }
    }
}
