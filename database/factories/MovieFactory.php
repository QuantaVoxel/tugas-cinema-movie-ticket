<?php

namespace Database\Factories;

use App\Enums\MovieSource;
use App\Enums\MovieStatus;
use App\Models\Movie;
use App\Models\User;
use Illuminate\Database\Eloquent\Factories\Factory;
use Illuminate\Support\Str;

/**
 * @extends Factory<Movie>
 */
class MovieFactory extends Factory
{
    /**
     * @return array<string, mixed>
     */
    public function definition(): array
    {
        $title = fake()->unique()->sentence(3);

        return [
            'source' => MovieSource::Manual,
            'kinocheck_id' => null,
            'tmdb_id' => null,
            'imdb_id' => null,
            'title' => $title,
            'slug' => Str::slug($title).'-'.fake()->unique()->numberBetween(100, 999),
            'release_year' => (int) fake()->year(),
            'release_date' => fake()->date(),
            'duration_minutes' => fake()->numberBetween(90, 165),
            'synopsis' => fake()->paragraph(),
            'poster_path' => null,
            'trailer_youtube_id' => 'dQw4w9WgXcQ',
            'trailer_url' => null,
            'trailer_thumbnail_url' => null,
            'genres' => ['Action', 'Drama'],
            'status' => MovieStatus::NowPlaying,
            'created_by' => User::factory()->admin(),
        ];
    }

    public function draft(): static
    {
        return $this->state(fn (array $attributes): array => [
            'status' => MovieStatus::Draft,
        ]);
    }

    public function comingSoon(): static
    {
        return $this->state(fn (array $attributes): array => [
            'status' => MovieStatus::ComingSoon,
        ]);
    }

    public function nowPlaying(): static
    {
        return $this->state(fn (array $attributes): array => [
            'status' => MovieStatus::NowPlaying,
        ]);
    }
}
