<?php

namespace Database\Factories;

use App\Models\Movie;
use App\Models\MovieCast;
use Illuminate\Database\Eloquent\Factories\Factory;

/**
 * @extends Factory<MovieCast>
 */
class MovieCastFactory extends Factory
{
    /**
     * @return array<string, mixed>
     */
    public function definition(): array
    {
        return [
            'movie_id' => Movie::factory(),
            'actor_name' => fake()->name(),
            'role_name' => fake()->firstName(),
            'avatar_path' => null,
            'sort_order' => 0,
        ];
    }
}
