<?php

use App\Http\Controllers\Admin\KinoCheckController;
use App\Http\Controllers\Admin\MovieController;
use Illuminate\Support\Facades\Route;

Route::prefix('admin')
    ->name('admin.')
    ->middleware(['auth', 'admin'])
    ->group(function (): void {
        Route::get('kinocheck/trailers', [KinoCheckController::class, 'trailers'])
            ->name('kinocheck.trailers');
        Route::get('kinocheck/lookup', [KinoCheckController::class, 'lookup'])
            ->name('kinocheck.lookup');

        Route::resource('movies', MovieController::class)->except(['show']);
    });
