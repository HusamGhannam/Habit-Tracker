<?php

use App\Models\User;
use App\Services\ReadSnapshot;
use Carbon\CarbonImmutable;
use Illuminate\Support\Facades\DB;

test('a top-level read snapshot runs in a read-only repeatable-read transaction', function () {
    $isolation = app(ReadSnapshot::class)->forUser(new User, function (CarbonImmutable $at): array {
        expect($at->getTimezone()->getName())->toBe('UTC');

        return [DB::scalar('SHOW transaction_isolation'), DB::scalar('SHOW transaction_read_only')];
    });

    expect($isolation)->toBe(['repeatable read', 'on'])
        ->and(DB::transactionLevel())->toBe(0);
});
