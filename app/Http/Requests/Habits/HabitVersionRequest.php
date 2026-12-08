<?php

namespace App\Http\Requests\Habits;

use App\Http\Requests\JsonMutationRequest;

class HabitVersionRequest extends JsonMutationRequest
{
    protected function prepareForValidation(): void
    {
        parent::prepareForValidation();
        $this->requireVersion();
    }

    public function rules(): array
    {
        return ['version' => ['required', 'integer:strict', 'min:1']];
    }
}
