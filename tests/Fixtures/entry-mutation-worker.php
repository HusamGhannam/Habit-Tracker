<?php

use App\Exceptions\ApiProblem;
use App\Models\Habit;
use App\Models\HabitEntry;
use App\Models\HabitTarget;
use App\Models\User;
use App\Services\EntryService;
use App\Services\HabitService;
use Illuminate\Contracts\Console\Kernel;
use Illuminate\Support\Facades\DB;

require __DIR__.'/../../vendor/autoload.php';

$app = require __DIR__.'/../../bootstrap/app.php';
$app->make(Kernel::class)->bootstrap();

if (! $app->environment('testing')) {
    throw new RuntimeException('The worker can run only against the verified test database.');
}

[, $operation, $userId, $habitId, $input, $label, $mode] = $argv;
DB::selectOne("SELECT set_config('application_name', ?, false)", [$label]);
$user = User::findOrFail($userId);
$input = json_decode($input, true, flags: JSON_THROW_ON_ERROR);
$entries = $app->make(EntryService::class);
$habits = $app->make(HabitService::class);

if ($mode === 'hold') {
    $barrier = static function (): void {
        fwrite(STDOUT, "holding\n");
        fflush(STDOUT);
        if (fgets(STDIN) !== "continue\n") {
            throw new RuntimeException('The test did not release its transaction barrier.');
        }
    };

    match ($operation) {
        'create' => HabitEntry::created($barrier),
        'edit' => HabitEntry::updated($barrier),
        'archive' => Habit::updated($barrier),
        'unit' => HabitTarget::created($barrier),
    };
}

try {
    $response = match ($operation) {
        'create' => (static function () use ($entries, $user, $habitId, $input): array {
            $result = $entries->create($user, $habitId, $input['key'], ['amount' => '2']);

            return ['status' => $result->replayed ? 200 : 201, 'id' => $result->entry->id];
        })(),
        'edit' => ['status' => 200, 'version' => $entries->update($user, (string) $input['id'], 1, ['amount' => $input['amount']])->version],
        'archive' => ['status' => 200, 'version' => $habits->setStatus($user, $habitId, 1, 'archived')->habit->version],
        'unit' => ['status' => 200, 'version' => $habits->update($user, $habitId, 1, ['unit' => 'books'])->habit->version],
    };
} catch (ApiProblem $problem) {
    $response = ['status' => $problem->getStatusCode(), 'code' => $problem->errorCode];
}

fwrite(STDOUT, json_encode($response, JSON_THROW_ON_ERROR)."\n");
