<?php

use App\Models\User;
use Illuminate\Database\QueryException;
use Illuminate\Foundation\Testing\DatabaseTransactions;
use Illuminate\Support\Facades\DB;

uses(DatabaseTransactions::class);

test('PostgreSQL defaults the user version to one and Eloquent returns an integer', function () {
    $user = User::factory()->create()->refresh();

    expect($user->version)->toBe(1)
        ->and($user->isFillable('version'))->toBeFalse();
});

test('direct updates cannot persist a nonpositive user version', function (int $version) {
    $user = User::factory()->create();

    expect(fn () => DB::transaction(fn () => DB::table('users')->where('id', $user->id)->update(['version' => $version])))
        ->toThrow(QueryException::class, 'users_version_positive');

    expect($user->refresh()->version)->toBe(1);
})->with([0, -1]);

test('the name column accepts one hundred characters', function () {
    $name = str_repeat('أ', 100);
    $user = User::factory()->create(['name' => $name]);

    expect($user->refresh()->name)->toBe($name);
});

test('direct writes cannot persist names longer than one hundred characters', function () {
    $user = User::factory()->create();

    expect(fn () => DB::transaction(fn () => DB::table('users')->where('id', $user->id)->update(['name' => str_repeat('أ', 101)])))
        ->toThrow(QueryException::class, 'character varying(100)');
});
