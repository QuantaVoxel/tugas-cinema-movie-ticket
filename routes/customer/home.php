<?php

use App\Http\Controllers\Customer\BookingPageController;
use Illuminate\Support\Facades\Route;

Route::get('/', BookingPageController::class)->name('home');
