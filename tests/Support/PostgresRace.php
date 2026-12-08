<?php

namespace Tests\Support;

use Illuminate\Support\Facades\DB;
use Illuminate\Support\Str;
use RuntimeException;
use Symfony\Component\Process\InputStream;
use Symfony\Component\Process\Process;

final class PostgresRace
{
    /**
     * Hold the first worker inside its write, and require PostgreSQL to observe the second blocked on a lock.
     * The worker prints a line "holding" before reading its release signal, and a JSON result on exit.
     */
    public static function run(string $script, array $firstArguments, array $secondArguments, array $environment = []): array
    {
        $label = 'habit-race-'.Str::uuid();
        $worker = base_path($script);
        $env = ['APP_ENV' => 'testing', ...$environment];
        $barrier = new InputStream;
        $first = (new Process([PHP_BINARY, $worker, ...$firstArguments, $label.'-a', 'hold'], base_path(), $env))
            ->setInput($barrier)->setTimeout(15);
        $second = (new Process([PHP_BINARY, $worker, ...$secondArguments, $label.'-b', 'go'], base_path(), $env))
            ->setTimeout(15);

        try {
            $first->start();
            if (! $first->waitUntil(fn (string $type, string $output): bool => str_contains($output, "holding\n"))) {
                throw new RuntimeException('The first worker never reached the transaction barrier.');
            }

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

            if (! $waiting) {
                throw new RuntimeException('PostgreSQL did not observe the second worker waiting on a lock. '.$second->getErrorOutput());
            }

            $barrier->write("continue\n");
            $barrier->close();
            foreach ([$first, $second] as $process) {
                if ($process->wait() !== 0) {
                    throw new RuntimeException($process->getErrorOutput());
                }
            }

            return [
                json_decode(trim(str_replace("holding\n", '', $first->getOutput())), true, flags: JSON_THROW_ON_ERROR),
                json_decode(trim($second->getOutput()), true, flags: JSON_THROW_ON_ERROR),
            ];
        } finally {
            $first->stop(0);
            $second->stop(0);
        }
    }
}
