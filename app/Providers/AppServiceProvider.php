<?php

namespace App\Providers;

use App\Models\User;
use Illuminate\Auth\Notifications\ResetPassword;
use Illuminate\Cache\RateLimiting\Limit;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\RateLimiter;
use Illuminate\Support\ServiceProvider;
use Illuminate\Support\Str;

class AppServiceProvider extends ServiceProvider
{
    /**
     * Register any application services.
     */
    public function register(): void
    {
        //
    }

    /**
     * Bootstrap any application services.
     */
    public function boot(): void
    {
        RateLimiter::for('registration', fn (Request $request) => Limit::perMinute(5)->by($request->ip()));
        RateLimiter::for('login', function (Request $request): array {
            $email = $request->json('email');
            $email = is_string($email) ? Str::lower(trim($email)) : '';

            return [
                Limit::perMinute(5)->by(hash('sha256', $email.'|'.$request->ip())),
                Limit::perMinute(25)->by($request->ip()),
            ];
        });
        ResetPassword::createUrlUsing(fn (User $user, string $token) => rtrim(config('app.url'), '/').'/reset-password?'.http_build_query([
            'token' => $token,
            'email' => $user->email,
        ], '', '&', PHP_QUERY_RFC3986));

        RateLimiter::for('password-recovery', fn (Request $request) => Limit::perMinute(3)->by($request->ip()));
        RateLimiter::for('analytics', fn (Request $request) => Limit::perMinute(30)->by((string) $request->user()->getAuthIdentifier()));
    }
}
