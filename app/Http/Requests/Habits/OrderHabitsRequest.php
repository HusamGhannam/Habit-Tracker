<?php

namespace App\Http\Requests\Habits;

final class OrderHabitsRequest extends HabitVersionRequest
{
    public function rules(): array
    {
        return [
            ...parent::rules(),
            'habit_ids' => ['present', 'array', 'list'],
            'habit_ids.*' => ['integer:strict', 'min:1', 'distinct:strict'],
        ];
    }
}
