<?php

use App\Models\User;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Str;
use Symfony\Component\Process\InputStream;
use Symfony\Component\Process\Process;

test('two real PostgreSQL connections serialize concurrent creates using the same key', function () {
    // Committed fixtures must be visible to both workers. The test removes only its own records.
    $user = User::factory()->create();
    $key = (string) Str::uuid();
    $label = 'habit-race-'.$key;
    $worker = base_path('tests/Fixtures/create-habit-worker.php');

    $barrier = new InputStream;
    $first = (new Process([PHP_BINARY, $worker, $user->id, $key, $label.'-a', 'hold'], base_path(), ['APP_ENV' => 'testing']))
        ->setInput($barrier)->setTimeout(15);
    $second = (new Process([PHP_BINARY, $worker, $user->id, $key, $label.'-b', 'go'], base_path(), ['APP_ENV' => 'testing']))
        ->setTimeout(15);

    try {
        $first->start();
        expect($first->waitUntil(fn (string $type, string $output): bool => str_contains($output, "holding\n")))->toBeTrue();
        $second->start();

        $deadline = microtime(true) + 5;
        do {
            $waiting = (bool) DB::scalar(<<<'SQL'
                SELECT EXISTS (
                    SELECT 1 FROM pg_stat_activity
                    WHERE application_name = ? AND wait_event_type = 'Lock'
                )
                SQL, [$label.'-b']);
            if (! $waiting) {
                usleep(10_000);
            }
        } while (! $waiting && $second->isRunning() && microtime(true) < $deadline);

        expect($waiting)->toBeTrue();
        $barrier->write("continue\n");
        $barrier->close();

        expect($first->wait())->toBe(0);
        expect($second->wait())->toBe(0);

        $created = json_decode(trim(str_replace("holding\n", '', $first->getOutput())), true, flags: JSON_THROW_ON_ERROR);
        $replay = json_decode(trim($second->getOutput()), true, flags: JSON_THROW_ON_ERROR);
        $habit = $user->habits()->sole();

        expect($created)->toBe(['id' => $habit->id, 'replayed' => false])
            ->and($replay)->toBe(['id' => $habit->id, 'replayed' => true])
            ->and($habit->targets()->count())->toBe(1)
            ->and($habit->statusHistory()->count())->toBe(1)
            ->and($user->idempotencyKeys()->count())->toBe(1)
            ->and($user->refresh()->version)->toBe(2);
    } finally {
        $first->stop(0);
        $second->stop(0);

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
