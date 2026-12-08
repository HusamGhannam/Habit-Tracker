<?php

namespace App\Http\Requests\Habits;

use App\Domain\Measurement\MeasurementRules;

final class ScheduleTargetRequest extends HabitVersionRequest
{
    public function rules(): array
    {
        return [
            ...parent::rules(),
            'amount' => ['required', 'string', 'regex:'.MeasurementRules::AMOUNT_PATTERN],
            'period' => ['required', 'in:daily,weekly,monthly'],
        ];
    }
}
