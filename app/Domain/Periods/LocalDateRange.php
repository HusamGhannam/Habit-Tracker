<?php

namespace App\Domain\Periods;

use Carbon\CarbonImmutable;
use InvalidArgumentException;

final readonly class LocalDateRange
{
    public ?CarbonImmutable $from;

    public ?CarbonImmutable $until;

    public function __construct(?string $from, ?string $to)
    {
        $this->from = self::parse($from);
        $end = self::parse($to);
        if ($this->from !== null && $end !== null && $end->lessThan($this->from)) {
            throw new InvalidArgumentException('The end date must be on or after the start date.');
        }

        // Civil calendar dates are represented on a neutral UTC clock until projected through a timezone.
        $this->until = $end?->addDay();
    }

    private static function parse(?string $date): ?CarbonImmutable
    {
        if ($date === null) {
            return null;
        }
        if (! preg_match('/\A(?!0000)\d{4}-\d{2}-\d{2}\z/', $date)) {
            throw new InvalidArgumentException('Dates must use YYYY-MM-DD.');
        }

        $parsed = CarbonImmutable::createFromFormat('!Y-m-d', $date, 'UTC');
        if ($parsed === null || $parsed->format('Y-m-d') !== $date) {
            throw new InvalidArgumentException('Choose a valid calendar date.');
        }

        return $parsed;
    }
}
