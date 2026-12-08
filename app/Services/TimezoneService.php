<?php

namespace App\Services;

use App\DTOs\TimezoneSchedule;
use App\Infrastructure\Timezone\ArchivedTimezoneRules;
use App\Infrastructure\Timezone\TimezoneRuleArchive;
use App\Models\Habit;
use App\Models\HabitTarget;
use App\Models\User;
use App\Models\UserTimezoneHistory;
use Carbon\CarbonImmutable;
use Illuminate\Support\Collection;
use Illuminate\Validation\ValidationException;
use LogicException;

final class TimezoneService
{
    public function __construct(
        private TimezoneRuleArchive $archive,
        private ArchivedTimezoneRules $rules,
    ) {}

    public function validateActiveRelease(string $timezone): string
    {
        $release = $this->archive->activeRelease();
        if ($this->archive->zonePath($release, $timezone) === null) {
            throw ValidationException::withMessages(['timezone' => 'Select a valid IANA timezone.']);
        }

        return $release;
    }

    public function current(User $user, CarbonImmutable $at): UserTimezoneHistory
    {
        $instant = $at->format('Y-m-d H:i:s.uP');

        return $user->timezoneHistory()
            ->where('effective_from', '<=', $instant)
            ->where(fn ($query) => $query->whereNull('effective_until')->orWhere('effective_until', '>', $instant))
            ->sole();
    }

    public function history(User $user): Collection
    {
        return $user->timezoneHistory()->orderBy('effective_from')->get();
    }

    /** The caller holds the user lock and owns the transaction. */
    public function schedule(User $user, string $timezone, CarbonImmutable $at): TimezoneSchedule
    {
        $current = $this->current($user, $at);
        $future = $user->timezoneHistory()->where('effective_from', '>', $at->format('Y-m-d H:i:s.uP'))->limit(2)->get();
        if ($future->count() > 1) {
            throw new LogicException('A user cannot have multiple pending timezone changes.');
        }
        $pending = $future->first();

        if ($timezone === $current->timezone || $timezone === $pending?->timezone) {
            return new TimezoneSchedule($current, $pending, $user->version);
        }

        $release = $this->validateActiveRelease($timezone);
        $boundary = $pending?->effective_from
            ?? $this->rules->around($current->tzdb_release, $current->timezone, $at)->nextBoundary($at);

        if ($pending === null) {
            $current->effective_until = $boundary;
            $current->save();
            $pending = new UserTimezoneHistory;
            $pending->effective_from = $boundary;
        }

        $pending->timezone = $timezone;
        $pending->tzdb_release = $release;
        $user->timezoneHistory()->save($pending);
        $this->rescheduleTargets($user, $pending);

        $user->version++;
        $user->save();

        return new TimezoneSchedule($current, $pending, $user->version);
    }

    private function rescheduleTargets(User $user, UserTimezoneHistory $switch): void
    {
        $boundary = $switch->effective_from;
        $instant = $boundary->format('Y-m-d H:i:s.uP');
        $habits = $user->habits()
            ->whereHas('targets', fn ($query) => $query->where('effective_from', '>', $instant))
            ->orderBy('id')->lockForUpdate()->get();
        if ($habits->isEmpty()) {
            return;
        }

        $rules = $this->rules->around($switch->tzdb_release, $switch->timezone, $boundary);
        $targets = HabitTarget::query()->whereIn('habit_id', $habits->modelKeys())
            ->where(fn ($query) => $query->whereNull('effective_until')->orWhere('effective_until', '>', $instant))
            ->orderBy('habit_id')->orderBy('effective_from')->lockForUpdate()->get()->groupBy('habit_id');

        foreach ($habits as $habit) {
            $timeline = $targets->get($habit->id);
            if ($timeline === null || $timeline->count() !== 2) {
                throw new LogicException('A rescheduled target must have exactly one adjoining predecessor.');
            }

            [$predecessor, $pending] = $timeline->all();
            if ($predecessor->effective_from->greaterThan($boundary)
                || ! $predecessor->effective_until?->equalTo($pending->effective_from)) {
                throw new LogicException('A pending target has an inconsistent predecessor.');
            }
            $this->moveTargetBoundary($habit, $predecessor, $pending, $rules->nextBoundary($boundary, $predecessor->period));
        }
    }

    private function moveTargetBoundary(Habit $habit, HabitTarget $predecessor, HabitTarget $pending, CarbonImmutable $boundary): void
    {
        if ($boundary->equalTo($pending->effective_from)) {
            return;
        }

        $earlier = $boundary->lessThan($pending->effective_from);
        $predecessor->effective_until = $boundary;
        $pending->effective_from = $boundary;

        // Shrink the interval losing time first so neither write overlaps its neighbor.
        if ($earlier) {
            $predecessor->save();
            $pending->save();
        } else {
            $pending->save();
            $predecessor->save();
        }

        $habit->version++;
        $habit->save();
    }
}
