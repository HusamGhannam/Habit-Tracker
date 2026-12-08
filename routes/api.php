<?php

use App\Http\Controllers\Api\V1\AccountController;
use App\Http\Controllers\Api\V1\AuthController;
use App\Http\Middleware\RequireFirstPartySession;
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
    });
});
