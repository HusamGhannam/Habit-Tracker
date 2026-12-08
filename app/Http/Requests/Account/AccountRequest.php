<?php

namespace App\Http\Requests\Account;

use App\Http\Requests\JsonMutationRequest;
use Closure;
use Illuminate\Support\Str;

abstract class AccountRequest extends JsonMutationRequest
{
    protected function prepareForValidation(): void
    {
        parent::prepareForValidation();

        $email = $this->json('email');
        if (is_string($email)) {
            $this->json()->set('email', Str::lower(trim($email)));
        }
    }

    protected function passwordRules(bool $new = false): array
    {
        $rules = ['bail', 'required', 'string', static function (string $attribute, string $value, Closure $fail): void {
            if (strlen($value) > 72 || str_contains($value, "\0")) {
                $fail('The password must contain at most 72 bytes and no null bytes.');
            }
        }];

        return $new ? [...$rules, 'min:12', 'confirmed'] : $rules;
    }
}
