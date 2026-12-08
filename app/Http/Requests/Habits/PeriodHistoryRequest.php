<?php

namespace App\Http\Requests\Habits;

use Illuminate\Foundation\Http\FormRequest;

final class PeriodHistoryRequest extends FormRequest
{
    public function validationData(): array
    {
        return $this->query();
    }

    public function rules(): array
    {
        return [
            'from' => ['required', 'string', 'date_format:Y-m-d'],
            'to' => ['required', 'string', 'date_format:Y-m-d'],
        ];
    }
}
