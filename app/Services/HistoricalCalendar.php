<?php

namespace App\Services;

use App\Domain\Periods\LocalDateRange;
use App\Domain\Periods\PeriodBounds;
use App\Domain\Periods\TimezoneInterval;
use App\Infrastructure\Timezone\ArchivedTimezoneRules;
use App\Models\User;

final class HistoricalCalendar
{
    public function __construct(private ArchivedTimezoneRules $archive) {}

    /** @return list<TimezoneInterval> */
    public function timeline(User $user, PeriodBounds $window): array
    {
        $versions = $user->timezoneHistory()
            ->where('effective_from', '<', $window->until->format('Y-m-d H:i:s.uP'))
            ->where(fn ($end) => $end->whereNull('effective_until')
                ->orWhere('effective_until', '>', $window->from->format('Y-m-d H:i:s.uP')))
            ->orderBy('effective_from')
            ->get();

        $rules = [];
        $zones = [];
        foreach ($versions as $zone) {
            $key = $zone->tzdb_release.'/'.$zone->timezone;
            $rules[$key] ??= $this->archive->between($zone->tzdb_release, $zone->timezone, $window);
            $zones[] = new TimezoneInterval(
                $zone->effective_from, $zone->effective_until, $zone->timezone, $zone->tzdb_release, $rules[$key],
            );
        }

        return $zones;
    }

    /** @param list<TimezoneInterval> $zones
     * @return list<PeriodBounds>
     */
    public function matchingIntervals(array $zones, LocalDateRange $dates, PeriodBounds $window): array
    {
        $matches = [];
        foreach ($zones as $zone) {
            $from = max($window->from, $zone->from);
            $until = min($window->until, $zone->until ?? $window->until);
            if (! $from->lessThan($until)) {
                continue;
            }

            foreach ($zone->rules->matchingIntervals($dates->from, $dates->until, new PeriodBounds($from, $until)) as $interval) {
                $last = array_key_last($matches);
                if ($last !== null && $interval->from->lessThanOrEqualTo($matches[$last]->until)) {
                    $matches[$last] = new PeriodBounds($matches[$last]->from, max($interval->until, $matches[$last]->until));
                } else {
                    $matches[] = $interval;
                }
            }
        }

        return $matches;
    }
}
