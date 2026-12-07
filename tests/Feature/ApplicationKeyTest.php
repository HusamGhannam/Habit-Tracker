<?php

use App\Infrastructure\Development\InitializeApplicationKey;
use Illuminate\Support\Facades\File;
use Illuminate\Support\Str;

beforeEach(function () {
    $this->environmentDirectory = sys_get_temp_dir().'/habit-key-'.Str::uuid();
    mkdir($this->environmentDirectory, 0700);
    $this->app->useEnvironmentPath($this->environmentDirectory)->loadEnvironmentFrom('.env');
});

afterEach(function () {
    File::deleteDirectory($this->environmentDirectory);
});

test('initialization generates a key only once', function () {
    $file = $this->app->environmentFilePath();
    file_put_contents($file, "APP_KEY=\n");
    config(['app.key' => '']);
    $initializer = $this->app->make(InitializeApplicationKey::class);

    $initializer->run();
    $generated = config('app.key');
    expect($generated)->toStartWith('base64:');
    $firstContents = hash_file('sha256', $file);

    $initializer->run();
    expect(hash('sha256', config('app.key')))->toBe(hash('sha256', $generated))
        ->and(hash_file('sha256', $file))->toBe($firstContents);
});

test('an inherited empty key cannot overwrite a populated environment file', function () {
    $file = $this->app->environmentFilePath();
    file_put_contents($file, "APP_KEY=base64:fixture\n");
    config(['app.key' => '']);
    $before = hash_file('sha256', $file);

    expect(fn () => $this->app->make(InitializeApplicationKey::class)->run())
        ->toThrow(RuntimeException::class, 'An existing application key is masked');
    expect(hash_file('sha256', $file))->toBe($before);
});
