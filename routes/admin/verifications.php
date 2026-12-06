<?php

use App\Http\Controllers\Admin\PaymentVerificationController;
use Illuminate\Support\Facades\Route;

Route::middleware(['auth', 'admin'])
    ->prefix('admin')
    ->name('admin.')
    ->group(function (): void {
        Route::get('verifications', [PaymentVerificationController::class, 'index'])
            ->name('verifications.index');

        Route::get('verifications/{booking}', [PaymentVerificationController::class, 'show'])
            ->name('verifications.show');

        Route::post('verifications/{booking}/approve', [PaymentVerificationController::class, 'approve'])
            ->name('verifications.approve');

        Route::post('verifications/{booking}/reject', [PaymentVerificationController::class, 'reject'])
            ->name('verifications.reject');
    });
