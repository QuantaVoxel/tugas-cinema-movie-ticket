<?php

namespace Database\Factories;

use App\Enums\SeatLockStatus;
use App\Enums\SeatType;
use App\Models\Booking;
use App\Models\BookingSeat;
use App\Models\Seat;
use App\Models\Showtime;
use Illuminate\Database\Eloquent\Factories\Factory;

/**
 * @extends Factory<BookingSeat>
 */
class BookingSeatFactory extends Factory
{
    /**
     * @return array<string, mixed>
     */
    public function definition(): array
    {
        return [
            'booking_id' => Booking::factory(),
            'showtime_id' => Showtime::factory(),
            'seat_id' => Seat::factory(),
            'seat_code' => 'R4-S6',
            'seat_type' => SeatType::Regular,
            'unit_price' => 50000,
            'lock_status' => SeatLockStatus::Reserved,
            'is_active' => 1,
        ];
    }

    public function buyout(): static
    {
        return $this->state(fn (array $attributes): array => [
            'lock_status' => SeatLockStatus::Buyout,
            'is_active' => 1,
        ]);
    }

    public function released(): static
    {
        return $this->state(fn (array $attributes): array => [
            'lock_status' => SeatLockStatus::Released,
            'is_active' => null,
        ]);
    }
}
