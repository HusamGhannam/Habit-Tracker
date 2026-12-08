<?php

use App\Models\Habit;
use App\Models\User;
use App\Services\HabitService;
use Illuminate\Contracts\Console\Kernel;
use Illuminate\Support\Facades\DB;

require __DIR__.'/../../vendor/autoload.php';

$app = require __DIR__.'/../../bootstrap/app.php';
$app->make(Kernel::class)->bootstrap();

if (! $app->environment('testing')) {
    throw new RuntimeException('The worker can run only against the verified test database.');
}

[, $userId, $key, $label, $mode] = $argv;
DB::selectOne("SELECT set_config('application_name', ?, false)", [$label]);
if ($mode === 'hold') {
    Habit::created(function (): void {
        fwrite(STDOUT, "holding\n");
        fflush(STDOUT);
        if (fgets(STDIN) !== "continue\n") {
            throw new RuntimeException('The test did not release its transaction barrier.');
        }
    });
}

$result = $app->make(HabitService::class)->create(User::findOrFail((int) $userId), $key, [
    'name' => 'Concurrent fixture',
    'unit' => 'pages',
    'allows_decimal' => false,
    'icon' => 'book',
    'color' => '#336699',
    'target' => ['amount' => '2', 'period' => 'daily'],
]);

fwrite(STDOUT, json_encode(['id' => $result->definition->habit->id, 'replayed' => $result->replayed], JSON_THROW_ON_ERROR)."\n");
