<?php

namespace App\Http\Requests\Account;

final class ResetPasswordRequest extends AccountRequest
{
    public function rules(): array
    {
        return [
            'email' => ['required', 'string', 'email:rfc', 'max:255'],
            'token' => ['required', 'string', 'max:255'],
            'password' => $this->passwordRules(new: true),
            'password_confirmation' => ['required', 'string'],
        ];
    }
}
