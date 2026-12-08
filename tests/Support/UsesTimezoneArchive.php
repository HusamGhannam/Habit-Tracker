<?php

namespace Tests\Support;

use Illuminate\Support\Facades\Artisan;
use Illuminate\Support\Facades\File;
use Illuminate\Support\Str;
use RuntimeException;

trait UsesTimezoneArchive
{
    private string $timezoneFixtureDirectory;

    protected function setUpUsesTimezoneArchive(): void
    {
        $this->timezoneFixtureDirectory = sys_get_temp_dir().'/habit-tzdb-'.Str::uuid();
        config([
            'habits.tzdb_archive' => $this->timezoneFixtureDirectory,
            'habits.tzdb_release' => '2025b',
        ]);

        if (Artisan::call('habits:archive-timezones', ['source' => base_path('tests/Fixtures/tzdata.zi')]) !== 0) {
            throw new RuntimeException(Artisan::output());
        }
    }

    protected function tearDownUsesTimezoneArchive(): void
    {
        File::deleteDirectory($this->timezoneFixtureDirectory);
    }
}
