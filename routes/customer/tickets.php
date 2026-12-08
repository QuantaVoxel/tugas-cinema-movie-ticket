<?php

use App\Http\Controllers\Customer\TicketController;
use Illuminate\Support\Facades\Route;

Route::middleware(['auth', 'customer'])->group(function (): void {
    Route::get('tickets', [TicketController::class, 'index'])
        ->name('tickets.index');

    Route::get('tickets/{booking}', [TicketController::class, 'show'])
        ->name('tickets.show');
});
