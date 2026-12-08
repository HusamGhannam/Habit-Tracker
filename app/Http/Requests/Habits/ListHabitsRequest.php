<?php

namespace App\Http\Requests\Habits;

use Illuminate\Foundation\Http\FormRequest;

final class ListHabitsRequest extends FormRequest
{
    public function validationData(): array
    {
        return $this->query();
    }

    public function rules(): array
    {
        return [
            'period' => ['sometimes', 'required', 'in:daily,weekly,monthly'],
            'status' => ['sometimes', 'required', 'in:active,archived,all'],
            'completion' => ['sometimes', 'required', 'in:completed,incomplete'],
            'search' => ['sometimes', 'nullable', 'string'],
            'sort' => ['sometimes', 'required', 'in:display_order,name,created_at'],
        ];
    }
}
