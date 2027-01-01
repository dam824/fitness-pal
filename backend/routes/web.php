<?php

use App\Http\Controllers\AccountController;
use App\Http\Controllers\JournalController;
use Illuminate\Support\Facades\Route;

Route::prefix('api')->group(function () {
    Route::get('/health', fn () => response()->json(['ready' => true]));
    Route::get('/session', [AccountController::class, 'session']);
    Route::post('/register', [AccountController::class, 'register'])->middleware('throttle:'.config('elan.attempts').',1');
    Route::post('/login', [AccountController::class, 'login'])->middleware('throttle:'.config('elan.attempts').',1');
    Route::middleware('auth')->group(function () {
        Route::post('/logout', [AccountController::class, 'logout']);
        Route::post('/invite', [AccountController::class, 'invite'])->middleware('throttle:6,1,invite:');
        Route::post('/password', [AccountController::class, 'password'])->middleware('throttle:5,1,password:');
        Route::get('/journal', [JournalController::class, 'show']);
        Route::put('/journal', [JournalController::class, 'update'])->middleware('throttle:120,1,journal:');
    });
});
