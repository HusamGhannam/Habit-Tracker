<?php

use App\Http\Controllers\Api\V1\AccountController;
use App\Http\Controllers\Api\V1\AnalyticsController;
use App\Http\Controllers\Api\V1\AuthController;
use App\Http\Controllers\Api\V1\DashboardController;
use App\Http\Controllers\Api\V1\EntryController;
use App\Http\Controllers\Api\V1\EntryHistoryController;
use App\Http\Controllers\Api\V1\HabitController;
use App\Http\Controllers\Api\V1\HabitPerformanceController;
use App\Http\Controllers\Api\V1\TargetController;
use App\Http\Middleware\RequireFirstPartySession;
use App\Http\Middleware\RequireIdempotencyKey;
use Illuminate\Support\Facades\Route;

Route::prefix('v1')->middleware(RequireFirstPartySession::class)->group(function (): void {
    Route::post('auth/register', [AuthController::class, 'register'])->middleware('throttle:registration');
    Route::post('auth/login', [AuthController::class, 'login'])->middleware('throttle:login');
    Route::post('auth/forgot-password', [AuthController::class, 'forgotPassword'])->middleware('throttle:password-recovery');
    Route::post('auth/reset-password', [AuthController::class, 'resetPassword'])->middleware('throttle:password-recovery');

    Route::middleware('auth:web')->group(function (): void {
        Route::post('auth/logout', [AuthController::class, 'logout']);
        Route::get('me', [AccountController::class, 'show']);
        Route::patch('me', [AccountController::class, 'update']);
        Route::put('me/password', [AccountController::class, 'changePassword']);
        Route::put('me/timezone', [AccountController::class, 'scheduleTimezone']);
        Route::get('me/timezone-history', [AccountController::class, 'timezoneHistory']);

        Route::get('dashboard', DashboardController::class);
        Route::get('habits', [HabitController::class, 'index']);
        Route::get('habits/{habit}', [HabitPerformanceController::class, 'details'])->whereNumber('habit');
        Route::get('habits/{habit}/progress', [HabitPerformanceController::class, 'progress'])->whereNumber('habit');
        Route::get('habits/{habit}/streaks', [HabitPerformanceController::class, 'streaks'])->whereNumber('habit');
        Route::get('habits/{habit}/periods', [HabitPerformanceController::class, 'periods'])->whereNumber('habit');
        Route::post('habits', [HabitController::class, 'store'])->middleware(RequireIdempotencyKey::class);
        Route::put('habits/order', [HabitController::class, 'reorder']);
        Route::patch('habits/{habit}', [HabitController::class, 'update'])->whereNumber('habit');
        Route::post('habits/{habit}/archive', [HabitController::class, 'archive'])->whereNumber('habit');
        Route::post('habits/{habit}/restore', [HabitController::class, 'restore'])->whereNumber('habit');
        Route::get('habits/{habit}/status-history', [HabitController::class, 'statusHistory'])->whereNumber('habit');
        Route::get('habits/{habit}/targets', [TargetController::class, 'history'])->whereNumber('habit');
        Route::put('habits/{habit}/pending-target', [TargetController::class, 'schedule'])->whereNumber('habit');

        Route::post('habits/{habit}/entries', [EntryController::class, 'store'])->whereNumber('habit')->middleware(RequireIdempotencyKey::class);
        Route::get('habits/{habit}/entries', [EntryHistoryController::class, 'index'])->whereNumber('habit');
        Route::get('entries', [EntryHistoryController::class, 'index']);
        Route::get('entries/{entry}', [EntryController::class, 'show'])->whereNumber('entry');
        Route::patch('entries/{entry}', [EntryController::class, 'update'])->whereNumber('entry');
        Route::delete('entries/{entry}', [EntryController::class, 'destroy'])->whereNumber('entry');

        Route::prefix('analytics')->name('analytics.')->middleware('throttle:analytics')->group(function (): void {
            Route::get('overview', AnalyticsController::class)->name('overview');
            Route::get('habits', AnalyticsController::class)->name('habits');
            Route::get('habits/{habit}', AnalyticsController::class)->name('habit')->whereNumber('habit');
            Route::get('trends', AnalyticsController::class)->name('trends');
            Route::get('heatmap', AnalyticsController::class)->name('heatmap');
            Route::get('behavior', AnalyticsController::class)->name('behavior');
            Route::get('comparison', AnalyticsController::class)->name('comparison');
        });
    });
});
