<?php

namespace App\Infrastructure\Timezone;

use Illuminate\Contracts\Config\Repository;
use RuntimeException;

final class TimezoneRuleArchive
{
    public function __construct(private Repository $config) {}

    public function directory(): string
    {
        return $this->config->get('habits.tzdb_archive');
    }

    public function activeRelease(): string
    {
        $release = $this->config->get('habits.tzdb_release');

        if (! is_string($release) || $this->zonePath($release, 'UTC') === null) {
            throw new RuntimeException('The active timezone database release is unavailable.');
        }

        return $release;
    }

    public function zonePath(string $release, string $timezone): ?string
    {
        if (! preg_match('/\A[0-9]{4}[a-z]+\z/', $release)
            || ! preg_match('~\A[A-Za-z0-9_+-]+(?:/[A-Za-z0-9_+-]+)*\z~', $timezone)) {
            return null;
        }

        $root = realpath($this->directory());
        $version = $root === false ? false : realpath($root.'/'.$release);
        if ($version !== $root.'/'.$release) {
            return null;
        }

        $file = realpath($version.'/'.$timezone);

        return $file !== false && str_starts_with($file, $version.'/') && is_file($file) && is_readable($file)
            && file_get_contents($file, false, null, 0, 4) === 'TZif'
            ? $file
            : null;
    }
}
