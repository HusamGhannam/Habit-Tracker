<?php

namespace App\Services;

use App\Models\User;
use Carbon\CarbonImmutable;
use Closure;
use Illuminate\Support\Facades\DB;

final class ReadSnapshot
{
    public function forUser(User $user, Closure $read): mixed
    {
        $nested = DB::transactionLevel() > 0;

        return DB::transaction(static function () use ($user, $read, $nested): mixed {
            if ($nested) {
                // A caller's transaction may have executed SQL before opening this read.
                User::query()->sharedLock()->findOrFail($user->id);
            } else {
                DB::statement('SET TRANSACTION ISOLATION LEVEL REPEATABLE READ READ ONLY');
            }

            return $read(CarbonImmutable::now('UTC'));
        });
    }
}
