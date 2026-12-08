<?php

namespace App\Queries;

use App\Models\HabitEntry;
use App\Models\User;
use Illuminate\Database\Eloquent\ModelNotFoundException;

final class EntryQuery
{
    public function owned(User $user, int|string $id): HabitEntry
    {
        $key = filter_var($id, FILTER_VALIDATE_INT, ['options' => ['min_range' => 1]]);
        if ($key === false) {
            throw (new ModelNotFoundException)->setModel(HabitEntry::class);
        }

        return HabitEntry::query()->whereKey($key)
            ->whereHas('habit', fn ($habit) => $habit->where('user_id', $user->id))
            ->firstOrFail();
    }
}
