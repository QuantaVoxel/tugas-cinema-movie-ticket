<?php

namespace Database\Factories;

use App\Enums\SeatSide;
use App\Enums\SeatType;
use App\Models\Seat;
use App\Models\Studio;
use Illuminate\Database\Eloquent\Factories\Factory;

/**
 * @extends Factory<Seat>
 */
class SeatFactory extends Factory
{
    /**
     * @return array<string, mixed>
     */
    public function definition(): array
    {
        $rowOrder = fake()->numberBetween(1, 7);
        $seatNumber = fake()->unique()->numberBetween(1, 18);
        $rowCode = 'R'.$rowOrder;

        return [
            'studio_id' => Studio::factory(),
            'row_label' => $rowCode,
            'row_code' => $rowCode,
            'row_order' => $rowOrder,
            'seat_number' => $seatNumber,
            'side' => $seatNumber <= 9 ? SeatSide::Left : SeatSide::Right,
            'seat_type' => SeatType::Regular,
            'seat_code' => $rowCode.'-S'.$seatNumber,
            'is_inset' => false,
            'display_order' => $seatNumber,
        ];
    }

    public function vip(): static
    {
        return $this->state(fn (array $attributes): array => [
            'row_label' => 'VIP',
            'row_code' => 'R8',
            'row_order' => 8,
            'seat_type' => SeatType::Vip,
        ]);
    }
}
