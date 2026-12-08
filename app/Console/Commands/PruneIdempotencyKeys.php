<?php

namespace App\Console\Commands;

use App\Models\IdempotencyKey;
use App\Models\User;
use Carbon\CarbonImmutable;
use Illuminate\Console\Command;
use Illuminate\Support\Facades\DB;

final class PruneIdempotencyKeys extends Command
{
    protected $signature = 'habits:prune-idempotency';

    protected $description = 'Remove a batch of expired idempotency records';

    public function handle(): int
    {
        $cutoff = CarbonImmutable::now('UTC')->format('Y-m-d H:i:s.uP');
        $groups = IdempotencyKey::query()->where('expires_at', '<=', $cutoff)
            ->orderBy('expires_at')->orderBy('id')->limit(1000)->get(['id', 'user_id'])->groupBy('user_id');
        $removed = 0;

        foreach ($groups as $userId => $keys) {
            $removed += DB::transaction(function () use ($userId, $keys, $cutoff): int {
                $user = User::query()->lockForUpdate()->find($userId);

                return $user === null ? 0 : $user->idempotencyKeys()->whereKey($keys->modelKeys())
                    ->where('expires_at', '<=', $cutoff)->delete();
            });
        }

        $this->info("Removed {$removed} expired idempotency record(s).");

        return self::SUCCESS;
    }
}
