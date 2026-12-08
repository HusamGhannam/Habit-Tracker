<?php

use App\Http\Controllers\Api\V1\AuthController;
use App\Http\Middleware\RequireFirstPartySession;
use Illuminate\Support\Facades\Route;

Route::prefix('v1')->middleware(RequireFirstPartySession::class)->group(function (): void {
    Route::post('auth/logout', [AuthController::class, 'logout'])->middleware('auth:web');
});
