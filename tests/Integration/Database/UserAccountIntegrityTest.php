<?php

use App\Models\User;
use Illuminate\Database\QueryException;
use Illuminate\Foundation\Testing\DatabaseTransactions;
use Illuminate\Support\Facades\DB;

uses(DatabaseTransactions::class);

test('PostgreSQL defaults the required account timestamps', function () {
    $id = DB::table('users')->insertGetId([
        'name' => 'Fixture',
        'email' => 'fixture@example.com',
        'password' => 'unused-fixture-hash',
    ]);
    $user = User::findOrFail($id);

    expect($user->created_at)->not->toBeNull()
        ->and($user->updated_at)->not->toBeNull()
        ->and($user->email_verified_at)->toBeNull()
        ->and(DB::scalar('SELECT pg_typeof(created_at)::text FROM users WHERE id = ?', [$id]))
        ->toBe('timestamp with time zone')
        ->and(DB::scalar('SELECT pg_typeof(email_verified_at)::text FROM users WHERE id = ?', [$id]))
        ->toBe('timestamp with time zone');
});

test('PostgreSQL retains an explicit account timestamp instant in another session timezone', function () {
    DB::statement("SET LOCAL TIME ZONE 'America/New_York'");
    $id = DB::table('users')->insertGetId([
        'name' => 'Fixture',
        'email' => 'timezone@example.com',
        'password' => 'unused-fixture-hash',
        'email_verified_at' => '2024-11-03 01:30:00-05:00',
    ]);

    expect(DB::scalar("SELECT to_char(email_verified_at AT TIME ZONE 'UTC', 'YYYY-MM-DD HH24:MI:SS') FROM users WHERE id = ?", [$id]))
        ->toBe('2024-11-03 06:30:00');
});

test('PostgreSQL rejects a noncanonical account email', function (string $email) {
    $user = User::factory()->create(['email' => 'existing@example.com']);

    expect(fn () => DB::transaction(fn () => DB::table('users')->where('id', $user->id)->update(['email' => $email])))
        ->toThrow(QueryException::class, 'users_email_normalized');

    expect($user->refresh()->email)->toBe('existing@example.com');
})->with(['EXISTING@example.com', ' existing@example.com', "existing@example.com\t"]);

test('PostgreSQL rejects a duplicate normalized email', function () {
    User::factory()->create(['email' => 'existing@example.com']);

    expect(fn () => DB::transaction(fn () => User::factory()->create(['email' => 'existing@example.com'])))
        ->toThrow(QueryException::class, 'users_email_unique');
});

test('PostgreSQL requires both account creation and update timestamps', function (string $column) {
    $user = User::factory()->create();

    expect(fn () => DB::transaction(fn () => DB::table('users')->where('id', $user->id)->update([$column => null])))
        ->toThrow(QueryException::class, '23502');
})->with(['created_at', 'updated_at']);
