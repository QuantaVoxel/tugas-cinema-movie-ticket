<?php

use App\Http\Controllers\Customer\LocationController;
use App\Http\Controllers\Customer\MovieCatalogController;
use Illuminate\Support\Facades\Route;

Route::get('movies', [MovieCatalogController::class, 'index'])->name('movies.index');
Route::get('search', [MovieCatalogController::class, 'search'])->name('movies.search');
Route::get('locations', [LocationController::class, 'index'])->name('locations.index');
Route::post('locations/select', [LocationController::class, 'select'])->name('locations.select');
