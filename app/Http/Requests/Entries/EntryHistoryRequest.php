<?php

namespace App\Http\Requests\Entries;

use Illuminate\Foundation\Http\FormRequest;

final class EntryHistoryRequest extends FormRequest
{
    public function validationData(): array
    {
        return $this->query();
    }

    public function rules(): array
    {
        return [
            'from' => ['sometimes', 'required', 'string', 'date_format:Y-m-d'],
            'to' => ['sometimes', 'required', 'string', 'date_format:Y-m-d'],
            'cursor' => ['sometimes', 'required', 'string', 'max:2048'],
            'limit' => ['sometimes', 'required', 'integer', 'min:1', 'max:100'],
            'include_archived' => ['sometimes', 'required', 'in:true,false,1,0'],
            'sort' => ['sometimes', 'required', 'in:newest,oldest'],
            'habit_id' => $this->route('habit') !== null
                ? ['missing']
                : ['sometimes', 'required', 'integer', 'min:1'],
        ];
    }
}
