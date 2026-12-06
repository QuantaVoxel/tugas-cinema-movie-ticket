<?php

namespace Database\Seeders;

use App\Enums\MovieSource;
use App\Enums\MovieStatus;
use App\Enums\ShowtimeStatus;
use App\Enums\UserRole;
use App\Models\Cinema;
use App\Models\Movie;
use App\Models\MovieCast;
use App\Models\Showtime;
use App\Models\Studio;
use App\Models\User;
use Illuminate\Database\Seeder;
use Illuminate\Support\Carbon;

class MovieAndShowtimeSeeder extends Seeder
{
    /**
     * Seed sample movies, casts, and multi-day showtimes for local development.
     */
    public function run(): void
    {
        $adminId = User::query()
            ->where('role', UserRole::Admin)
            ->value('id');

        $moviesData = [
            [
                'slug' => 'ford-v-ferrari',
                'source' => MovieSource::Manual,
                'title' => 'Ford v Ferrari',
                'release_year' => 2019,
                'release_date' => '2019-11-15',
                'duration_minutes' => 122,
                'synopsis' => 'American car designer Carroll Shelby and fearless British race car driver Ken Miles battle corporate interference and the laws of physics to build a revolutionary race car for Ford and challenge Ferrari at Le Mans.',
                'trailer_youtube_id' => 'zyYgDtY2AMY',
                'trailer_url' => 'https://www.youtube.com/watch?v=zyYgDtY2AMY',
                'trailer_thumbnail_url' => 'https://i.ytimg.com/vi/zyYgDtY2AMY/hqdefault.jpg',
                'genres' => ['Action', 'Drama', 'Biography'],
                'status' => MovieStatus::NowPlaying,
                'casts' => [
                    ['actor_name' => 'Christian Bale', 'role_name' => 'Ken Miles'],
                    ['actor_name' => 'Matt Damon', 'role_name' => 'Carroll Shelby'],
                    ['actor_name' => 'Jon Bernthal', 'role_name' => 'Lee Iacocca'],
                    ['actor_name' => 'Caitriona Balfe', 'role_name' => 'Mollie Miles'],
                    ['actor_name' => 'Tracy Letts', 'role_name' => 'Henry Ford II'],
                ],
            ],
            [
                'slug' => 'dune-part-two',
                'source' => MovieSource::Manual,
                'title' => 'Dune: Part Two',
                'release_year' => 2024,
                'release_date' => '2024-03-01',
                'duration_minutes' => 166,
                'synopsis' => 'Paul Atreides unites with Chani and the Fremen while on a warpath of revenge against the conspirators who destroyed his family, facing a choice between the love of his life and the fate of the known universe.',
                'trailer_youtube_id' => 'Way9Dexny3w',
                'trailer_url' => 'https://www.youtube.com/watch?v=Way9Dexny3w',
                'trailer_thumbnail_url' => 'https://i.ytimg.com/vi/Way9Dexny3w/hqdefault.jpg',
                'genres' => ['Sci-Fi', 'Adventure', 'Drama'],
                'status' => MovieStatus::NowPlaying,
                'casts' => [
                    ['actor_name' => 'Timothee Chalamet', 'role_name' => 'Paul Atreides'],
                    ['actor_name' => 'Zendaya', 'role_name' => 'Chani'],
                    ['actor_name' => 'Rebecca Ferguson', 'role_name' => 'Lady Jessica'],
                    ['actor_name' => 'Javier Bardem', 'role_name' => 'Stilgar'],
                ],
            ],
            [
                'slug' => 'the-wild-robot',
                'source' => MovieSource::Manual,
                'title' => 'The Wild Robot',
                'release_year' => 2024,
                'release_date' => '2024-09-27',
                'duration_minutes' => 102,
                'synopsis' => 'After a shipwreck, an intelligent robot called Roz is stranded on an uninhabited island. To survive the harsh environment, Roz bonds with the island animals and cares for an orphaned baby goose.',
                'trailer_youtube_id' => '67vbA5ZJdKQ',
                'trailer_url' => 'https://www.youtube.com/watch?v=67vbA5ZJdKQ',
                'trailer_thumbnail_url' => 'https://i.ytimg.com/vi/67vbA5ZJdKQ/hqdefault.jpg',
                'genres' => ['Animation', 'Adventure', 'Family'],
                'status' => MovieStatus::ComingSoon,
                'casts' => [
                    ['actor_name' => 'Lupita Nyongo', 'role_name' => 'Roz'],
                    ['actor_name' => 'Pedro Pascal', 'role_name' => 'Fink'],
                    ['actor_name' => 'Kit Connor', 'role_name' => 'Brightbill'],
                ],
            ],
        ];

        $seededMovies = [];

        foreach ($moviesData as $movieData) {
            $casts = $movieData['casts'];
            unset($movieData['casts']);

            $movie = Movie::query()->updateOrCreate(
                ['slug' => $movieData['slug']],
                [
                    ...$movieData,
                    'created_by' => $adminId,
                ],
            );

            foreach ($casts as $index => $cast) {
                MovieCast::query()->updateOrCreate(
                    [
                        'movie_id' => $movie->id,
                        'actor_name' => $cast['actor_name'],
                    ],
                    [
                        'role_name' => $cast['role_name'],
                        'sort_order' => $index,
                    ],
                );
            }

            if ($movie->status === MovieStatus::NowPlaying) {
                $seededMovies[] = $movie;
            }
        }

        if ($seededMovies === []) {
            return;
        }

        $studios = Studio::query()
            ->with('cinema')
            ->whereHas('cinema', fn ($query) => $query->where('is_active', true))
            ->get();

        if ($studios->isEmpty()) {
            return;
        }

        $cleaningBuffer = (int) config('cinema.cleaning_buffer_minutes', 15);
        $slotHours = [
            ['hour' => 13, 'minute' => 30],
            ['hour' => 16, 'minute' => 45],
            ['hour' => 19, 'minute' => 45],
        ];

        foreach ($studios as $studioIndex => $studio) {
            /** @var Cinema $cinema */
            $cinema = $studio->cinema;
            $timezone = $cinema->timezone ?: 'Asia/Jakarta';
            $movie = $seededMovies[$studioIndex % count($seededMovies)];
            $duration = (int) ($movie->duration_minutes ?? 120);

            for ($dayOffset = 0; $dayOffset < 9; $dayOffset++) {
                $localDate = Carbon::now($timezone)->startOfDay()->addDays($dayOffset);

                foreach ($slotHours as $slot) {
                    $localStart = $localDate->copy()->setTime($slot['hour'], $slot['minute']);
                    $startsAtUtc = $localStart->copy()->utc();
                    $endsAtUtc = $startsAtUtc->copy()->addMinutes($duration + $cleaningBuffer);

                    Showtime::query()->firstOrCreate(
                        [
                            'studio_id' => $studio->id,
                            'starts_at' => $startsAtUtc,
                        ],
                        [
                            'movie_id' => $movie->id,
                            'show_date' => $localDate->toDateString(),
                            'ends_at' => $endsAtUtc,
                            'regular_price' => 50000,
                            'vip_price' => 85000,
                            'status' => ShowtimeStatus::Active,
                        ],
                    );
                }
            }
        }
    }
}
