<?php

namespace App\Services;

use App\Domain\Measurement\MeasurementRules;
use App\DTOs\TargetSchedule;
use App\DTOs\TargetTimeline;
use App\Infrastructure\Timezone\ArchivedTimezoneRules;
use App\Models\Habit;
use App\Models\HabitTarget;
use App\Models\User;
use App\Queries\HabitQuery;
use Carbon\CarbonImmutable;
use Illuminate\Validation\ValidationException;
use InvalidArgumentException;

final class TargetService
{
    public function __construct(
        private HabitQuery $habits,
        private MeasurementRules $measurement,
        private TimezoneService $timezones,
        private ArchivedTimezoneRules $rules,
    ) {}

    public function initial(Habit $habit, array $input): void
    {
        $target = new HabitTarget;
        $target->forceFill([
            ...$this->specification($input['amount'], $input['period'], $habit->unit, $habit->allows_decimal, 'target.amount'),
            'effective_from' => $habit->start_at,
        ]);
        $habit->targets()->save($target);
    }

    /** The caller holds the user and habit row locks and owns the transaction. */
    public function schedule(User $user, Habit $habit, TargetTimeline $timeline, array $input, CarbonImmutable $at): bool
    {
        $current = $timeline->current;
        $base = $timeline->pending ?? $current;
        $next = $this->specification(
            $input['amount'] ?? $base->target_amount,
            $input['period'] ?? $base->period,
            $input['unit'] ?? $base->unit,
            $input['allows_decimal'] ?? $base->allows_decimal,
        );

        if ($this->matches($current, $next) || $this->matches($base, $next)) {
            return false;
        }

        $pending = $timeline->pending ?? new HabitTarget;
        if (! $pending->exists) {
            $boundary = $this->nextBoundary($user, $current->period, $at);
            $current->effective_until = $boundary;
            $current->save();
            $pending->effective_from = $boundary;
        }
        $pending->forceFill($next);
        $habit->targets()->save($pending);

        return true;
    }

    public function result(User $user, Habit $habit, CarbonImmutable $at): TargetSchedule
    {
        $targets = $this->habits->timeline($habit, $at);
        $pending = $targets->pending;
        if ($pending === null) {
            return new TargetSchedule($targets, $habit->version, false, false);
        }

        $activation = $pending->effective_from;
        $zone = $this->timezones->current($user, $activation);
        $rules = $this->rules->around($zone->tzdb_release, $zone->timezone, $activation);

        return new TargetSchedule(
            $targets,
            $habit->version,
            $pending->period !== $targets->current->period || $pending->unit !== $targets->current->unit,
            ! $rules->nextBoundary($activation->subMicrosecond(), $pending->period)->equalTo($activation),
        );
    }

    private function specification(
        string $amount, string $period, string $unit, bool $allowsDecimal, string $amountField = 'amount',
    ): array {
        try {
            $this->measurement->validateUnit($unit, $allowsDecimal);
        } catch (InvalidArgumentException $exception) {
            throw ValidationException::withMessages(['allows_decimal' => $exception->getMessage()]);
        }

        try {
            $amount = $this->measurement->amount($amount, $allowsDecimal);
        } catch (InvalidArgumentException $exception) {
            throw ValidationException::withMessages([$amountField => $exception->getMessage()]);
        }

        return ['target_amount' => $amount, 'period' => $period, 'unit' => $unit, 'allows_decimal' => $allowsDecimal];
    }

    private function matches(HabitTarget $target, array $input): bool
    {
        return $target->target_amount === $input['target_amount']
            && $target->period === $input['period']
            && $target->unit === $input['unit']
            && $target->allows_decimal === $input['allows_decimal'];
    }

    private function nextBoundary(User $user, string $period, CarbonImmutable $at): CarbonImmutable
    {
        $current = $this->timezones->current($user, $at);
        $boundary = $this->rules->around($current->tzdb_release, $current->timezone, $at)->nextBoundary($at, $period);
        if ($current->effective_until?->lessThan($boundary)) {
            $switch = $current->effective_until;
            $next = $this->timezones->current($user, $switch);

            return $this->rules->around($next->tzdb_release, $next->timezone, $switch)->nextBoundary($switch, $period);
        }

        return $boundary;
    }
}
