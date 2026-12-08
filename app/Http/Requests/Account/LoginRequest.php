<?php

namespace App\Http\Requests\Account;

final class LoginRequest extends AccountRequest
{
    public function rules(): array
    {
        return [
            'email' => ['required', 'string', 'email:rfc', 'max:255'],
            'password' => $this->passwordRules(),
        ];
    }
}
