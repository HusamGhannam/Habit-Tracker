<?php

namespace App\Infrastructure\Timezone;

use App\Domain\Periods\CivilTimezoneRules;
use App\Domain\Periods\PeriodBounds;
use Carbon\CarbonImmutable;
use RuntimeException;
use Symfony\Component\Process\Process;

final class ArchivedTimezoneRules
{
    public function __construct(private TimezoneRuleArchive $archive) {}

    public function around(string $release, string $timezone, CarbonImmutable $instant): CivilTimezoneRules
    {
        $utcYear = $instant->utc()->year;

        return $this->load($release, $timezone, $utcYear - 1, $utcYear + 2);
    }

    public function between(string $release, string $timezone, PeriodBounds $range): CivilTimezoneRules
    {
        return $this->load($release, $timezone, $range->from->utc()->year - 1, $range->until->utc()->year + 2);
    }

    private function load(string $release, string $timezone, int $firstYear, int $lastYear): CivilTimezoneRules
    {
        $file = $this->archive->zonePath($release, $timezone);
        if ($file === null) {
            throw new RuntimeException('The recorded timezone rules are unavailable.');
        }

        $years = $firstYear.','.$lastYear;
        $output = (new Process(['zdump', '-i', '-c', $years, $file], env: ['LC_ALL' => 'C']))->setTimeout(5)->mustRun()->getOutput();

        $initialOffset = null;
        $transitions = [];

        foreach (explode("\n", $output) as $line) {
            if ($line === '' || str_starts_with($line, 'TZ=')) {
                continue;
            }

            [$date, $time, $offset] = explode("\t", $line, 4);
            $seconds = $this->offsetInSeconds($offset);
            if ($date === '-') {
                $initialOffset = $seconds;
            } else {
                $clock = array_pad(explode(':', $time), 3, '00');
                $local = CarbonImmutable::createFromFormat('!Y-m-d H:i:s', $date.' '.implode(':', $clock), 'UTC');
                $transitions[$local->getTimestamp() - $seconds] = $seconds;
            }
        }

        if ($initialOffset === null) {
            throw new RuntimeException('The recorded timezone rules could not be read.');
        }

        return new CivilTimezoneRules($initialOffset, $transitions);
    }

    private function offsetInSeconds(string $offset): int
    {
        if (! preg_match('/\A([+-])([0-9]{2})([0-9]{2})?([0-9]{2})?\z/', $offset, $parts)) {
            throw new RuntimeException('The recorded timezone rules contain an invalid offset.');
        }

        return ($parts[1] === '-' ? -1 : 1)
            * ((int) $parts[2] * 3600 + (int) ($parts[3] ?? 0) * 60 + (int) ($parts[4] ?? 0));
    }
}
