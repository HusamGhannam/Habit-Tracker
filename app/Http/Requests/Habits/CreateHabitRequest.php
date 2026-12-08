<?php

namespace App\Http\Requests\Habits;

use App\Domain\Measurement\MeasurementRules;

final class CreateHabitRequest extends HabitDefinitionRequest
{
    public function rules(): array
    {
        return [
            ...$this->definitionRules(),
            'target' => ['required', 'array:amount,period'],
            'target.amount' => ['required', 'string', 'regex:'.MeasurementRules::AMOUNT_PATTERN],
            'target.period' => ['required', 'in:daily,weekly,monthly'],
        ];
    }
}
