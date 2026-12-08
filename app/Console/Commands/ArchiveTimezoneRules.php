<?php

namespace App\Console\Commands;

use App\Infrastructure\Timezone\TimezoneRuleArchive;
use Illuminate\Console\Command;
use Illuminate\Filesystem\Filesystem;
use Illuminate\Support\Str;
use RuntimeException;
use Symfony\Component\Process\Process;

final class ArchiveTimezoneRules extends Command
{
    protected $signature = 'habits:archive-timezones {source=/usr/share/zoneinfo/tzdata.zi}';

    protected $description = 'Compile an installed IANA timezone data release into the versioned rule archive';

    public function handle(TimezoneRuleArchive $archive, Filesystem $files): int
    {
        $source = realpath($this->argument('source'));
        if ($source === false || ! is_file($source) || ! is_readable($source)) {
            $this->error('Provide a readable tzdata.zi source file.');

            return self::FAILURE;
        }
        $contents = $files->get($source);
        if (! preg_match('/\A# version ([0-9]{4}[a-z]+)\b/', $contents, $matches)) {
            $this->error('The source does not identify an IANA timezone data release.');

            return self::FAILURE;
        }

        $release = $matches[1];
        $root = $archive->directory();
        $target = $root.'/'.$release;
        $files->ensureDirectoryExists($root, 0700);
        $staging = $root.'/.staging-'.Str::uuid();
        $files->makeDirectory($staging, 0700);

        try {
            if (is_dir($target)) {
                if ($archive->zonePath($release, 'UTC') === null
                    || ! $files->exists($target.'/tzdata.zi')
                    || ! hash_equals(hash('sha256', $contents), hash_file('sha256', $target.'/tzdata.zi'))) {
                    throw new RuntimeException('This release already exists with different or incomplete rules.');
                }
            } else {
                $files->put($staging.'/tzdata.zi', $contents);
                (new Process(['zic', '-d', $staging, $staging.'/tzdata.zi']))->setTimeout(30)->mustRun();
                if (! $files->isFile($staging.'/UTC') || ! rename($staging, $target)) {
                    throw new RuntimeException('The compiled release could not be published.');
                }
            }
        } catch (RuntimeException $exception) {
            $this->error($exception->getMessage());

            return self::FAILURE;
        } finally {
            $files->deleteDirectory($staging);
        }

        $this->info("Archived IANA timezone release {$release}.");

        return self::SUCCESS;
    }
}
