<?php

namespace App\Domain\Measurement;

use InvalidArgumentException;

final class MeasurementRules
{
    public const AMOUNT_PATTERN = '/\A(?:0|[1-9][0-9]{0,8})(?:\.[0-9]{1,3})?\z/';

    private const WHOLE_UNITS = ['times', 'sessions', 'pages', 'books', 'repetitions', 'steps', 'words'];

    private const DECIMAL_UNITS = ['minutes', 'hours', 'meters', 'km', 'ml', 'liters', 'grams', 'kg'];

    public function validateUnit(string $unit, bool $allowsDecimal): void
    {
        $name = strtolower($unit);
        if (($allowsDecimal && in_array($name, self::WHOLE_UNITS, true))
            || (! $allowsDecimal && in_array($name, self::DECIMAL_UNITS, true))) {
            throw new InvalidArgumentException('Use the precision defined for this measurement unit.');
        }
    }

    public function amount(string $amount, bool $allowsDecimal): string
    {
        if (! preg_match(self::AMOUNT_PATTERN, $amount)) {
            throw new InvalidArgumentException('Use a decimal string with at most three fractional digits.');
        }

        [$whole, $fraction] = explode('.', $amount, 2) + [1 => ''];
        $fraction = str_pad($fraction, 3, '0');

        if ($whole === '0' && $fraction === '000') {
            throw new InvalidArgumentException('The amount must be greater than zero.');
        }
        if (! $allowsDecimal && $fraction !== '000') {
            throw new InvalidArgumentException('This unit requires a whole number.');
        }

        return $whole.'.'.$fraction;
    }
}
