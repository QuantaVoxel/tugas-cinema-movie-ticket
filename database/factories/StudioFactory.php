<?php

namespace Database\Factories;

use App\Models\Cinema;
use App\Models\Studio;
use Illuminate\Database\Eloquent\Factories\Factory;

/**
 * @extends Factory<Studio>
 */
class StudioFactory extends Factory
{
    /**
     * @return array<string, mixed>
     */
    public function definition(): array
    {
        return [
            'cinema_id' => Cinema::factory(),
            'name' => 'Studio '.fake()->unique()->numberBetween(1, 99),
            'regular_rows' => 7,
            'r1_seats_per_side' => 8,
            'regular_seats_per_side' => 9,
            'vip_seats_per_side' => 4,
            'total_seats' => 132,
            'is_active' => true,
        ];
    }

    public function fullFirstRow(): static
    {
        return $this->state(fn (array $attributes): array => [
            'r1_seats_per_side' => 9,
            'total_seats' => 134,
        ]);
    }
}
