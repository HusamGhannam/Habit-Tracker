<?php

namespace App\Http\Requests\Account;

final class UpdateProfileRequest extends AccountRequest
{
    protected function prepareForValidation(): void
    {
        parent::prepareForValidation();
        $this->requireVersion();
    }

    public function rules(): array
    {
        return [
            'name' => ['sometimes', 'required', 'string', 'max:100'],
            'email' => ['sometimes', 'required', 'string', 'email:rfc', 'max:255'],
            'version' => ['required', 'integer:strict', 'min:1'],
        ];
    }
}
