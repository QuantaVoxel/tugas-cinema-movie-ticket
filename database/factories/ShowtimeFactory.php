<?php

namespace Database\Factories;

use App\Enums\ShowtimeStatus;
use App\Models\Movie;
use App\Models\Showtime;
use App\Models\Studio;
use Illuminate\Database\Eloquent\Factories\Factory;
use Illuminate\Support\Carbon;

/**
 * @extends Factory<Showtime>
 */
class ShowtimeFactory extends Factory
{
    /**
     * @return array<string, mixed>
     */
    public function definition(): array
    {
        $startsAt = Carbon::now()->addDay()->setTime(19, 45);
        $endsAt = $startsAt->copy()->addMinutes(135);

        return [
            'movie_id' => Movie::factory(),
            'studio_id' => Studio::factory(),
            'show_date' => $startsAt->toDateString(),
            'starts_at' => $startsAt,
            'ends_at' => $endsAt,
            'regular_price' => 50000,
            'vip_price' => 85000,
            'status' => ShowtimeStatus::Active,
        ];
    }

    public function cancelled(): static
    {
        return $this->state(fn (array $attributes): array => [
            'status' => ShowtimeStatus::Cancelled,
        ]);
    }
}
