<?php

use Illuminate\Foundation\Testing\DatabaseTransactions;
use Illuminate\Support\Facades\DB;

uses(DatabaseTransactions::class);

beforeEach(function () {
    DB::statement('CREATE TEMPORARY TABLE users (name varchar(255) NOT NULL) ON COMMIT DROP');

    // The migration issues unqualified statements. Confirm they resolve only to this fixture.
    expect((int) DB::scalar("SELECT (to_regclass('users') = to_regclass('pg_temp.users'))::int"))->toBe(1);

    $this->migration = require database_path('migrations/2026_12_07_140000_enforce_user_name_and_version.php');
});

test('the user migration can be reversed and reapplied without losing names', function () {
    DB::table('users')->insert(['name' => 'Existing user']);

    $this->migration->up();
    expect((int) DB::table('users')->value('version'))->toBe(1);

    $this->migration->down();
    $legacyName = str_repeat('أ', 101);
    DB::table('users')->insert(['name' => $legacyName]);

    expect(DB::table('users')->orderBy('name')->pluck('name')->all())
        ->toEqualCanonicalizing(['Existing user', $legacyName]);
    expect(DB::scalar(<<<'SQL'
        SELECT count(*) FROM pg_attribute
        WHERE attrelid = 'pg_temp.users'::regclass
          AND attname = 'version' AND NOT attisdropped
        SQL))->toEqual(0);

    DB::table('users')->where('name', $legacyName)->update(['name' => 'Second user']);
    $this->migration->up();

    expect(DB::table('users')->orderBy('name')->pluck('name')->all())->toBe(['Existing user', 'Second user'])
        ->and(DB::table('users')->pluck('version')->map(fn ($version) => (int) $version)->all())->toBe([1, 1]);
});

test('the user migration rejects legacy names that would be altered', function () {
    $legacyName = str_repeat('a', 100).' ';
    DB::table('users')->insert(['name' => $legacyName]);

    expect(fn () => $this->migration->up())->toThrow(RuntimeException::class, 'An existing user name exceeds 100 characters');
    expect(DB::table('users')->value('name'))->toBe($legacyName);
});
