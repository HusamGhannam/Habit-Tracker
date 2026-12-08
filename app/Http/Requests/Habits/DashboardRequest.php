<?php

namespace App\Http\Requests\Habits;

use Illuminate\Foundation\Http\FormRequest;

final class DashboardRequest extends FormRequest
{
    public function validationData(): array
    {
        return $this->query();
    }

    public function rules(): array
    {
        return [
            'period' => ['sometimes', 'required', 'in:daily,weekly,monthly'],
            'completion' => ['sometimes', 'required', 'in:completed,incomplete'],
        ];
    }
}
