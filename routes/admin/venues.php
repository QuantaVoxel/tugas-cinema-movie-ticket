<?php

use App\Http\Controllers\Admin\CinemaController;
use App\Http\Controllers\Admin\ShowtimeController;
use App\Http\Controllers\Admin\StudioController;
use Illuminate\Support\Facades\Route;

Route::prefix('admin')
    ->name('admin.')
    ->middleware(['auth', 'admin'])
    ->group(function (): void {
        Route::get('venues', [CinemaController::class, 'index'])->name('venues.index');
        Route::redirect('cinemas', '/admin/venues')->name('cinemas.index');

        Route::resource('cinemas', CinemaController::class)
            ->only(['store', 'update', 'destroy']);

        Route::resource('studios', StudioController::class)
            ->only(['store', 'update', 'destroy']);

        Route::post('showtimes/preview-batch', [ShowtimeController::class, 'previewBatch'])
            ->name('showtimes.preview-batch');
        Route::post('showtimes/batch', [ShowtimeController::class, 'storeBatch'])
            ->name('showtimes.store-batch');

        Route::resource('showtimes', ShowtimeController::class)
            ->only(['index', 'store', 'update', 'destroy']);
    });
