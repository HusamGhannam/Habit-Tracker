<?php

namespace App\Http\Requests\Account;

final class ChangePasswordRequest extends AccountRequest
{
    protected function prepareForValidation(): void
    {
        parent::prepareForValidation();
        $this->requireVersion();
    }

    public function rules(): array
    {
        return [
            'current_password' => $this->passwordRules(),
            'password' => $this->passwordRules(new: true),
            'password_confirmation' => ['required', 'string'],
            'version' => ['required', 'integer:strict', 'min:1'],
        ];
    }
}
