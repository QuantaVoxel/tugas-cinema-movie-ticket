<?php

namespace Database\Factories;

use App\Enums\BookingStatus;
use App\Models\Booking;
use App\Models\Showtime;
use App\Models\User;
use Illuminate\Database\Eloquent\Factories\Factory;
use Illuminate\Support\Str;

/**
 * @extends Factory<Booking>
 */
class BookingFactory extends Factory
{
    /**
     * @return array<string, mixed>
     */
    public function definition(): array
    {
        return [
            'booking_code' => 'CT-'.now()->format('Ymd').'-'.Str::upper(Str::random(4)),
            'eticket_code' => null,
            'user_id' => User::factory(),
            'showtime_id' => Showtime::factory(),
            'seat_count' => 1,
            'total_amount' => 50000,
            'currency' => (string) config('cinema.currency.code', 'IDR'),
            'status' => BookingStatus::PendingPayment,
            'expires_at' => now()->addMinutes((int) config('cinema.booking_hold_minutes', 15)),
            'submitted_at' => null,
            'verified_by' => null,
            'verified_at' => null,
            'rejection_reason' => null,
            'cancelled_at' => null,
        ];
    }

    public function waitingVerification(): static
    {
        return $this->state(fn (array $attributes): array => [
            'status' => BookingStatus::WaitingVerification,
            'submitted_at' => now(),
        ]);
    }

    public function confirmed(): static
    {
        return $this->state(fn (array $attributes): array => [
            'status' => BookingStatus::Confirmed,
            'eticket_code' => 'ETK-'.now()->format('Ymd').'-'.Str::upper(Str::random(4)),
            'submitted_at' => now()->subMinutes(5),
            'verified_at' => now(),
        ]);
    }
}
