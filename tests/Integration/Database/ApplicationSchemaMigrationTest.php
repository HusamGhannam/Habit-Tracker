<?php

use Illuminate\Foundation\Testing\DatabaseTransactions;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Str;

uses(DatabaseTransactions::class);

test('the application schema migrates, rolls back, and reapplies in a disposable PostgreSQL schema', function () {
    $schema = 'habit_fixture_'.strtolower(Str::random(12));
    DB::statement("CREATE SCHEMA {$schema}");
    DB::statement("SET LOCAL search_path = {$schema}, public");

    $scaffold = require database_path('migrations/0001_01_01_000000_create_users_table.php');
    $userConstraints = require database_path('migrations/2026_12_07_140000_enforce_user_name_and_version.php');
    $migrations = array_map(fn (string $file) => require $file, glob(database_path('migrations/2026_12_08_*.php')));

    $scaffold->up();
    $userConstraints->up();
    DB::table('users')->insert([
        'id' => 80,
        'name' => 'Legacy user',
        'email' => 'legacy@example.com',
        'password' => 'unused-fixture-hash',
        'created_at' => '2024-06-01 01:02:03',
        'updated_at' => '2024-06-01 01:02:03',
    ]);

    foreach ($migrations as $migration) {
        $migration->up();
    }

    expect(DB::scalar("SELECT to_char(created_at AT TIME ZONE 'UTC', 'YYYY-MM-DD HH24:MI:SS') FROM users WHERE id = 80"))
        ->toBe('2024-06-01 01:02:03');

    $makeUser = fn (string $localPart) => (int) DB::table('users')->insertGetId([
        'name' => 'New user',
        'email' => "{$localPart}@example.com",
        'password' => 'unused-fixture-hash',
        'created_at' => '2024-06-01 01:02:03+00',
        'updated_at' => '2024-06-01 01:02:03+00',
    ]);
    $firstId = $makeUser('first');
    expect($firstId)->toBeGreaterThan(80);

    $applicationTables = ['users', 'habits', 'habit_targets', 'habit_entries', 'habit_status_histories', 'user_timezone_histories', 'idempotency_keys'];
    foreach ($applicationTables as $table) {
        expect((int) DB::scalar(
            'SELECT (to_regclass(?) = to_regclass(?))::int',
            [$table, "{$schema}.{$table}"]
        ))->toBe(1);

        expect(DB::scalar(
            "SELECT is_identity FROM information_schema.columns WHERE table_schema = ? AND table_name = ? AND column_name = 'id'",
            [$schema, $table]
        ))->toBe('YES');
    }

    DB::table('users')->where('id', 80)->update(['email_verified_at' => '2024-06-01 01:02:03.123456+00']);
    expect(fn () => $migrations[0]->down())->toThrow(RuntimeException::class, 'subsecond precision');
    DB::table('users')->where('id', 80)->update(['email_verified_at' => null]);

    foreach (array_reverse($migrations) as $migration) {
        $migration->down();
    }

    foreach (array_slice($applicationTables, 1) as $table) {
        expect(DB::scalar('SELECT to_regclass(?)', ["{$schema}.{$table}"]))->toBeNull();
    }
    expect(DB::scalar('SELECT name FROM users WHERE id = 80'))->toBe('Legacy user');
    $nextId = DB::table('users')->insertGetId([
        'name' => 'Rollback user',
        'email' => 'rollback@example.com',
        'password' => 'unused-fixture-hash',
        'created_at' => '2024-06-01 01:02:03',
        'updated_at' => '2024-06-01 01:02:03',
    ]);
    expect($nextId)->toBeGreaterThan($firstId);

    foreach ($migrations as $migration) {
        $migration->up();
    }

    expect($makeUser('reapplied'))->toBeGreaterThan($nextId);
});
