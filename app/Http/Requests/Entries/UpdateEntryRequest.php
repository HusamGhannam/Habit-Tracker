<?php

namespace App\Http\Requests\Entries;

final class UpdateEntryRequest extends EntryRequest
{
    protected function prepareForValidation(): void
    {
        parent::prepareForValidation();
        $this->requireVersion();
    }

    public function rules(): array
    {
        return [
            ...$this->fields(),
            'amount' => ['sometimes', ...$this->fields()['amount']],
            'version' => ['required', 'integer:strict', 'min:1'],
        ];
    }
}
