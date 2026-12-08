<?php

namespace App\Http\Requests\Habits;

use App\Http\Requests\JsonMutationRequest;

abstract class HabitDefinitionRequest extends JsonMutationRequest
{
    protected function prepareForValidation(): void
    {
        parent::prepareForValidation();

        // The global empty-string middleware maps empty values to null. The contract permits an empty icon.
        $icon = json_decode($this->getContent())->icon ?? null;
        if (is_string($icon) && trim($icon) === '') {
            $this->json()->set('icon', '');
        }
    }

    protected function definitionRules(): array
    {
        return [
            'name' => ['required', 'string', 'max:100'],
            'description' => ['nullable', 'string'],
            'motivation' => ['nullable', 'string'],
            'unit' => ['required', 'string', 'max:50'],
            'allows_decimal' => ['required', 'boolean:strict'],
            'icon' => ['present', 'string', 'max:50'],
            'color' => ['required', 'string', 'regex:/\A#[0-9A-Fa-f]{6}\z/'],
        ];
    }
}
