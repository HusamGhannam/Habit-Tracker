<?php

use App\Exceptions\ApiExceptionRenderer;
use App\Infrastructure\Development\TestDatabaseManager;
use Illuminate\Database\QueryException;
use Illuminate\Foundation\Application;
use Illuminate\Foundation\Bootstrap\LoadConfiguration;
use Illuminate\Foundation\Configuration\Exceptions;
use Illuminate\Foundation\Configuration\Middleware;
use Illuminate\Http\Request;
use Illuminate\Support\Env;
use Illuminate\Support\Facades\Log;

$app = Application::configure(basePath: dirname(__DIR__))
    ->withRouting(
        web: __DIR__.'/../routes/web.php',
        api: __DIR__.'/../routes/api.php',
        commands: __DIR__.'/../routes/console.php',
        health: '/up',
    )
    ->withMiddleware(function (Middleware $middleware): void {
        $middleware->statefulApi();
        $middleware->redirectGuestsTo('/login');
    })
    ->withExceptions(function (Exceptions $exceptions): void {
        $exceptions->report(function (QueryException $exception): void {
            // Both the formatted query and the driver error can contain private values.
            Log::error('Database query failed.', [
                'connection' => $exception->getConnectionName(),
                'sqlstate' => (string) $exception->getCode(),
            ]);
        })->stop();

        $exceptions->render(new ApiExceptionRenderer);

        $exceptions->shouldRenderJsonWhen(
            fn (Request $request) => $request->is('api/*') || $request->expectsJson(),
        );
    })->create();
$app->afterBootstrapping(LoadConfiguration::class, static function (Application $app): void {
    if ($app->environment('testing') || Env::get('APP_ENV') === 'testing' || Env::get('LARAVEL_PARALLEL_TESTING')) {
        TestDatabaseManager::enable($app);
    }
});

return $app;
