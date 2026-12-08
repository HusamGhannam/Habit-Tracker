<?php

namespace App\Http\Requests\Account;

final class RegisterRequest extends AccountRequest
{
    public function rules(): array
    {
        return [
            'name' => ['required', 'string', 'max:100'],
            'email' => ['required', 'string', 'email:rfc', 'max:255'],
            'password' => $this->passwordRules(new: true),
            'password_confirmation' => ['required', 'string'],
            'timezone' => ['required', 'string', 'max:100'],
        ];
    }
}
