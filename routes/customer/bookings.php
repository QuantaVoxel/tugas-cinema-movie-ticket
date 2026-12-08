<?php

use App\Http\Controllers\Customer\BookingController;
use App\Http\Controllers\Customer\PaymentProofController;
use Illuminate\Support\Facades\Route;

Route::middleware('auth')->group(function (): void {
    Route::middleware('customer')->group(function (): void {
        Route::post('bookings', [BookingController::class, 'store'])
            ->name('bookings.store');

        Route::get('bookings/{booking}', [BookingController::class, 'show'])
            ->name('bookings.show');

        Route::post('bookings/{booking}/payment-proof', [PaymentProofController::class, 'store'])
            ->name('bookings.payment-proof.store');

        Route::post('bookings/{booking}/cancel', [BookingController::class, 'cancel'])
            ->name('bookings.cancel');
    });

    Route::get('bookings/{booking}/payment-proof/file', [PaymentProofController::class, 'show'])
        ->name('bookings.payment-proof.file');
});
