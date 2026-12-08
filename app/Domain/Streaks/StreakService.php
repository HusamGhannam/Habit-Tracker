<?php

namespace App\Domain\Streaks;

use App\Domain\Periods\PeriodState;
use App\Domain\Progress\ProgressResult;
use InvalidArgumentException;

final class StreakService
{
    /**
     * Evaluate the habit's contiguous lifetime history through the shared evaluation instant.
     *
     * @param  iterable<ProgressResult>  $results
     */
    public function evaluate(iterable $results): Streaks
    {
        $counts = [0, 0];
        $states = [StreakState::Pending, StreakState::Pending];
        $provisional = [false, false];
        $longest = [[], []];
        $previous = null;

        foreach ($results as $result) {
            $period = $result->period;
            if ($previous !== null && (! $period->bounds->from->equalTo($previous->bounds->until)
                || $previous->state === PeriodState::Ongoing)) {
                throw new InvalidArgumentException('Streaks require contiguous periods, with any ongoing period last.');
            }
            if ($previous !== null && ! $period->startsSequence
                && ($previous->target->frequency !== $period->target->frequency
                    || $previous->target->unit !== $period->target->unit
                    || (! $previous->active && $period->active))) {
                throw new InvalidArgumentException('A frequency change, unit change or restoration must start a new streak sequence.');
            }
            $previous = $period;

            if ($period->startsSequence) {
                $counts = [0, 0];
                $states = [StreakState::Pending, StreakState::Pending];
                $provisional = [false, false];
            }
            if (! $period->isEligible()) {
                continue;
            }

            $frequency = $period->target->frequency->value;
            $ongoing = $period->state === PeriodState::Ongoing;

            foreach ([$result->participated(), $result->achieved()] as $type => $success) {
                $record = $longest[$type][$frequency] ?? new StreakRecord(0, 0);

                if ($success) {
                    $counts[$type]++;
                    $states[$type] = StreakState::Secured;
                    $provisional[$type] = $ongoing;
                } elseif ($ongoing) {
                    $states[$type] = StreakState::Pending;
                } else {
                    $counts[$type] = 0;
                    $states[$type] = StreakState::Broken;
                }

                $best = max($record->length, $counts[$type]);
                $longest[$type][$frequency] = new StreakRecord(
                    $ongoing ? $record->confirmedLength : $best,
                    $best,
                );
            }
        }

        $streaks = [];
        foreach ($counts as $type => $count) {
            $current = $previous?->active
                ? new CurrentStreak($count, $previous->target->frequency, $states[$type], $provisional[$type])
                : null;
            $streaks[] = new StreakResult($current, $longest[$type]);
        }

        return new Streaks(...$streaks);
    }
}
