<?php

use App\Models\User;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Str;
use Tests\Support\PostgresRace;

test('two real PostgreSQL connections serialize concurrent creates using the same key', function () {
    // Committed fixtures must be visible to both workers. The test removes only its own records.
    $user = User::factory()->create();
    $key = (string) Str::uuid();

    try {
        [$created, $replay] = PostgresRace::run('tests/Fixtures/create-habit-worker.php', [$user->id, $key], [$user->id, $key]);
        $habit = $user->habits()->sole();

        expect($created)->toBe(['id' => $habit->id, 'replayed' => false])
            ->and($replay)->toBe(['id' => $habit->id, 'replayed' => true])
            ->and($habit->targets()->count())->toBe(1)
            ->and($habit->statusHistory()->count())->toBe(1)
            ->and($user->idempotencyKeys()->count())->toBe(1)
            ->and($user->refresh()->version)->toBe(2);
    } finally {
        DB::transaction(function () use ($user): void {
            $habitIds = $user->habits()->pluck('id');
            DB::table('habit_status_histories')->whereIn('habit_id', $habitIds)->delete();
            DB::table('habit_targets')->whereIn('habit_id', $habitIds)->delete();
            $user->habits()->delete();
            $user->idempotencyKeys()->delete();
            $user->delete();
        });
    }
});
