<?php

return [
    'currency' => [
        'code' => env('CINEMA_CURRENCY_CODE', 'IDR'),
        'symbol' => env('CINEMA_CURRENCY_SYMBOL', 'Rp'),
        'minor_unit' => (int) env('CINEMA_CURRENCY_MINOR_UNIT', 1),
    ],

    'booking_hold_minutes' => (int) env('CINEMA_BOOKING_HOLD_MINUTES', 15),

    'max_seats_per_booking' => (int) env('CINEMA_MAX_SEATS_PER_BOOKING', 6),

    'cleaning_buffer_minutes' => (int) env('CINEMA_CLEANING_BUFFER_MINUTES', 15),
];
