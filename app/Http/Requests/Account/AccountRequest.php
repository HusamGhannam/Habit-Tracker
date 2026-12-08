<?php

namespace App\Http\Requests\Account;

use App\Exceptions\ApiProblem;
use Closure;
use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Support\Str;
use Illuminate\Validation\Validator;
use stdClass;

abstract class AccountRequest extends FormRequest
{
    protected function prepareForValidation(): void
    {
        if (! $this->isJson() || ! json_decode($this->getContent()) instanceof stdClass) {
            throw new ApiProblem(400, 'BAD_REQUEST', 'A JSON object is required.');
        }

        $email = $this->json('email');
        if (is_string($email)) {
            $this->json()->set('email', Str::lower(trim($email)));
        }
    }

    public function validationData(): array
    {
        return $this->json()->all();
    }

    public function withValidator(Validator $validator): void
    {
        $validator->after(function (Validator $validator): void {
            foreach (array_diff(array_keys($this->validationData()), array_keys($validator->getRules())) as $field) {
                $validator->errors()->add((string) $field, 'This field is not allowed.');
            }
        });
    }

    protected function requireVersion(): void
    {
        if (! array_key_exists('version', $this->validationData())) {
            throw new ApiProblem(428, 'VERSION_REQUIRED', 'The account version is required.');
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
