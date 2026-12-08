<?php

use App\Http\Controllers\Admin\KinoCheckController;
use App\Http\Controllers\Admin\MovieController;
use App\Http\Controllers\Admin\OmdbController;
use Illuminate\Support\Facades\Route;

Route::prefix('admin')
    ->name('admin.')
    ->middleware(['auth', 'admin'])
    ->group(function (): void {
        Route::get('kinocheck/trailers', [KinoCheckController::class, 'trailers'])
            ->name('kinocheck.trailers');
        Route::get('kinocheck/lookup', [KinoCheckController::class, 'lookup'])
            ->name('kinocheck.lookup');

        Route::get('omdb/search', [OmdbController::class, 'search'])
            ->name('omdb.search');
        Route::get('omdb/import', [OmdbController::class, 'import'])
            ->name('omdb.import');
        Route::post('omdb/quick-import', [OmdbController::class, 'quickImport'])
            ->name('omdb.quick-import');

        Route::resource('movies', MovieController::class)->except(['show']);
    });
