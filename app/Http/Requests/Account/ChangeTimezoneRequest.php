<?php

namespace App\Http\Requests\Account;

final class ChangeTimezoneRequest extends AccountRequest
{
    protected function prepareForValidation(): void
    {
        parent::prepareForValidation();
        $this->requireVersion();
    }

    public function rules(): array
    {
        return [
            'timezone' => ['required', 'string', 'max:100'],
            'version' => ['required', 'integer:strict', 'min:1'],
        ];
    }
}
