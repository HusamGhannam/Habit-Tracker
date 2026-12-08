<?php

namespace App\Http\Requests\Entries;

final class CreateEntryRequest extends EntryRequest
{
    public function rules(): array
    {
        return $this->fields();
    }
}
