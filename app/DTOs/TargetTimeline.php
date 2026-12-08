<?php

namespace App\DTOs;

use App\Models\HabitTarget;
use Carbon\CarbonImmutable;
use Illuminate\Support\Collection;
use LogicException;

final readonly class TargetTimeline
{
    /** @param Collection<int, HabitTarget> $past */
    public function __construct(
        public HabitTarget $current,
        public ?HabitTarget $pending,
        public Collection $past,
    ) {}

    /** @param Collection<int, HabitTarget> $targets */
    public static function at(Collection $targets, CarbonImmutable $at): self
    {
        $started = $targets->filter(fn (HabitTarget $target) => $target->effective_from->lessThanOrEqualTo($at));
        [$past, $current] = $started->partition(
            fn (HabitTarget $target) => $target->effective_until?->lessThanOrEqualTo($at) ?? false,
        );
        $future = $targets->diff($started);

        if ($current->count() !== 1 || $future->count() > 1) {
            throw new LogicException('A habit must have one current target and at most one pending target.');
        }

        return new self($current->first(), $future->first(), $past->values());
    }
}
