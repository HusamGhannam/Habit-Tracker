<?php

namespace App\Http\Requests;

use App\Exceptions\ApiProblem;
use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Validation\Validator;
use stdClass;

abstract class JsonMutationRequest extends FormRequest
{
    protected function prepareForValidation(): void
    {
        if (! $this->isJson() || ! json_decode($this->getContent()) instanceof stdClass) {
            throw new ApiProblem(400, 'BAD_REQUEST', 'A JSON object is required.');
        }
    }

    public function validationData(): array
    {
        return $this->json()->all();
    }

    public function withValidator(Validator $validator): void
    {
        $validator->after(function (Validator $validator): void {
            foreach (array_diff(array_keys($this->validationData()), array_keys($this->rules())) as $field) {
                $validator->errors()->add((string) $field, 'This field is not allowed.');
            }
        });
    }

    abstract public function rules(): array;

    protected function requireVersion(): void
    {
        if (! array_key_exists('version', $this->validationData())) {
            throw new ApiProblem(428, 'VERSION_REQUIRED', 'The version is required.');
        }
    }
}
