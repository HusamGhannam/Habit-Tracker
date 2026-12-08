<?php

namespace App\Http\Requests\Entries;

use App\Domain\Activity\PerformedInstant;
use App\Domain\Measurement\MeasurementRules;
use App\Http\Requests\JsonMutationRequest;
use Closure;
use InvalidArgumentException;

abstract class EntryRequest extends JsonMutationRequest
{
    protected function fields(): array
    {
        return [
            'amount' => ['required', 'string', 'regex:'.MeasurementRules::AMOUNT_PATTERN],
            'performed_at' => ['sometimes', 'required', 'string', static function (string $attribute, mixed $value, Closure $fail): void {
                if (! is_string($value)) {
                    return;
                }

                try {
                    PerformedInstant::parse($value);
                } catch (InvalidArgumentException $exception) {
                    $fail($exception->getMessage());
                }
            }],
            'note' => ['sometimes', 'nullable', 'string', static function (string $attribute, mixed $value, Closure $fail): void {
                if (is_string($value) && str_contains($value, "\0")) {
                    $fail('The note must not contain null bytes.');
                }
            }],
        ];
    }
}
