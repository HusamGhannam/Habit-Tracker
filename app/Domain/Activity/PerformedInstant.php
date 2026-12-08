<?php

namespace App\Domain\Activity;

use Carbon\CarbonImmutable;
use DateTimeImmutable;
use InvalidArgumentException;

final class PerformedInstant
{
    public static function parse(string $value): CarbonImmutable
    {
        $pattern = '/\A(\d{4}-\d{2}-\d{2})[Tt](\d{2}:\d{2}:[0-5]\d)(?:\.(\d{1,6}))?([Zz]|[+-](?:[01]\d|2[0-3]):[0-5]\d)\z/';
        if (! preg_match($pattern, $value, $parts)) {
            throw new InvalidArgumentException('Use an ISO timestamp with an explicit UTC offset and at most six fractional digits.');
        }

        $offset = strtoupper($parts[4]) === 'Z' ? '+00:00' : $parts[4];
        $instant = DateTimeImmutable::createFromFormat(
            '!Y-m-d\TH:i:s.uP',
            $parts[1].'T'.$parts[2].'.'.str_pad($parts[3], 6, '0').$offset,
        );

        if ($instant === false || DateTimeImmutable::getLastErrors() !== false || str_starts_with($parts[1], '0000-')) {
            throw new InvalidArgumentException('Use a valid calendar date and time.');
        }

        return CarbonImmutable::instance($instant)->utc();
    }
}
