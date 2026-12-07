<?php

namespace App\Infrastructure\Development;

use Dotenv\Dotenv;
use Illuminate\Contracts\Console\Kernel;
use Illuminate\Foundation\Application;
use RuntimeException;

final class InitializeApplicationKey
{
    public function __construct(private Application $app, private Kernel $artisan) {}

    public function run(): void
    {
        if (filled($this->app['config']->get('app.key'))) {
            return;
        }

        $contents = file_get_contents($this->app->environmentFilePath());

        if ($contents === false) {
            throw new RuntimeException('The local environment file could not be read.');
        }

        $environment = Dotenv::parse($contents);

        if (filled($environment['APP_KEY'] ?? null)) {
            throw new RuntimeException('An existing application key is masked by the process environment.');
        }

        if ($this->artisan->call('key:generate', ['--no-interaction' => true]) !== 0
            || blank($this->app['config']->get('app.key'))) {
            throw new RuntimeException('Could not initialize the application key. Check that the local environment file has an empty APP_KEY entry.');
        }
    }
}
