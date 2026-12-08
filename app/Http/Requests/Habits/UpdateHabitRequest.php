<?php

namespace App\Http\Requests\Habits;

final class UpdateHabitRequest extends HabitDefinitionRequest
{
    protected function prepareForValidation(): void
    {
        parent::prepareForValidation();
        $this->requireVersion();
    }

    public function rules(): array
    {
        return [
            ...array_map(fn (array $rules) => ['sometimes', ...$rules], $this->definitionRules()),
            'version' => ['required', 'integer:strict', 'min:1'],
        ];
    }
}
