<?php

use App\Infrastructure\Timezone\ArchivedTimezoneRules;
use App\Infrastructure\Timezone\TimezoneRuleArchive;
use Carbon\CarbonImmutable;
use Illuminate\Support\Facades\Artisan;
use Tests\Support\UsesTimezoneArchive;

uses(UsesTimezoneArchive::class);

test('archived timezone data resolves skipped and repeated midnights', function (string $timezone, string $at, string $expected) {
    $instant = CarbonImmutable::parse($at);
    $rules = app(ArchivedTimezoneRules::class)->around('2025b', $timezone, $instant);

    expect($rules->nextBoundary($instant)->toIso8601String())->toBe($expected);
})->with([
    'midnight gap' => ['America/Havana', '2026-03-08T03:00:00Z', '2026-03-08T05:00:00+00:00'],
    'midnight overlap uses the first occurrence' => ['America/Havana', '2026-11-01T03:00:00Z', '2026-11-01T04:00:00+00:00'],
    'entire local date skipped' => ['Pacific/Apia', '2011-12-29T20:00:00Z', '2011-12-30T10:00:00+00:00'],
]);

test('archive import is repeatable and historical lookup does not fall back to another release', function () {
    $archive = app(TimezoneRuleArchive::class);
    $original = $archive->zonePath('2025b', 'UTC');
    expect($original)->not->toBeNull();

    expect(Artisan::call('habits:archive-timezones', ['source' => base_path('tests/Fixtures/tzdata.zi')]))->toBe(0);
    config(['habits.tzdb_release' => '2026c']);

    expect($archive->zonePath('2025b', 'UTC'))->toBe($original)
        ->and($archive->zonePath('2026c', 'UTC'))->toBeNull()
        ->and($archive->zonePath('2025b', '../UTC'))->toBeNull();
    expect(fn () => $archive->activeRelease())->toThrow(RuntimeException::class, 'unavailable');
});
