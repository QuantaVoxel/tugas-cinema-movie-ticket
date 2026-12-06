<?php

namespace App\Http\Controllers\Customer;

use App\Enums\MovieStatus;
use App\Http\Controllers\Controller;
use App\Models\Cinema;
use App\Models\Movie;
use App\Models\MovieCast;
use App\Models\Showtime;
use Illuminate\Database\Eloquent\Builder;
use Illuminate\Database\Eloquent\Relations\Relation;
use Illuminate\Http\Request;
use Inertia\Inertia;
use Inertia\Response;

class MovieCatalogController extends Controller
{
    public function index(Request $request): Response
    {
        $rawStatus = is_string($request->query('status')) ? trim($request->query('status')) : '';
        $statusFilter = in_array($rawStatus, [MovieStatus::NowPlaying->value, MovieStatus::ComingSoon->value], true)
            ? MovieStatus::from($rawStatus)
            : null;

        $availableGenres = $this->availableGenres();
        $rawGenre = is_string($request->query('genre')) ? trim($request->query('genre')) : '';
        $matchedGenre = $this->resolveCanonicalGenre($rawGenre, $availableGenres);

        /** @var array<string, int|string> $rawCounts */
        $rawCounts = Movie::query()
            ->whereIn('status', [MovieStatus::NowPlaying->value, MovieStatus::ComingSoon->value])
            ->selectRaw('status, COUNT(*) as aggregate')
            ->groupBy('status')
            ->pluck('aggregate', 'status')
            ->all();

        $nowPlayingCount = (int) ($rawCounts[MovieStatus::NowPlaying->value] ?? 0);
        $comingSoonCount = (int) ($rawCounts[MovieStatus::ComingSoon->value] ?? 0);

        return Inertia::render('customer/Movies', [
            'movies' => Inertia::defer(fn (): array => $this->queryCatalogMovies(
                statusFilter: $statusFilter,
                genreFilter: $matchedGenre,
            )),
            'filters' => [
                'status' => $statusFilter instanceof MovieStatus ? $statusFilter->value : '',
                'genre' => $matchedGenre ?? '',
            ],
            'genres' => $availableGenres,
            'stats' => [
                'total' => $nowPlayingCount + $comingSoonCount,
                'now_playing' => $nowPlayingCount,
                'coming_soon' => $comingSoonCount,
            ],
        ]);
    }

    public function search(Request $request): Response
    {
        $queryTerm = is_string($request->query('q')) ? trim($request->query('q')) : '';
        $rawGenre = is_string($request->query('genre')) ? trim($request->query('genre')) : '';
        $cinemaId = $request->filled('cinema') && is_numeric($request->query('cinema'))
            ? $request->integer('cinema')
            : null;

        $availableGenres = $this->availableGenres();
        $matchedGenre = $this->resolveCanonicalGenre($rawGenre, $availableGenres);

        $cinemas = Cinema::query()
            ->active()
            ->select(['id', 'name', 'city'])
            ->orderBy('city')
            ->orderBy('name')
            ->get()
            ->map(static fn (Cinema $cinema): array => [
                'id' => $cinema->id,
                'name' => $cinema->name,
                'city' => $cinema->city,
            ])
            ->values()
            ->all();

        $selectedCinemaId = $cinemaId !== null
            && collect($cinemas)->contains(static fn (array $cinema): bool => $cinema['id'] === $cinemaId)
            ? $cinemaId
            : null;

        $movies = $this->queryCatalogMovies(
            searchTerm: $queryTerm,
            genreFilter: $matchedGenre,
            cinemaId: $selectedCinemaId,
        );

        return Inertia::render('customer/Search', [
            'movies' => $movies,
            'filters' => [
                'q' => $queryTerm,
                'genre' => $matchedGenre ?? '',
                'cinema' => $selectedCinemaId,
            ],
            'genres' => $availableGenres,
            'cinemas' => $cinemas,
        ]);
    }

    /**
     * @return array<int, array{
     *     id: int,
     *     title: string,
     *     slug: string,
     *     release_year: int|null,
     *     release_date: string|null,
     *     duration_minutes: int|null,
     *     synopsis: string|null,
     *     poster_url: string|null,
     *     trailer_youtube_id: string|null,
     *     genres: array<int, string>,
     *     status: string,
     *     status_label: string,
     *     casts: array<int, array{id: int, actor_name: string, role_name: string|null, avatar_url: string|null}>,
     *     cinemas: array<int, array{id: int, name: string, city: string}>
     * }>
     */
    private function queryCatalogMovies(
        ?MovieStatus $statusFilter = null,
        string $searchTerm = '',
        ?string $genreFilter = null,
        ?int $cinemaId = null,
    ): array {
        $escapedSearch = $this->escapeLike($searchTerm);

        return Movie::query()
            ->whereIn('status', [MovieStatus::NowPlaying->value, MovieStatus::ComingSoon->value])
            ->when($statusFilter !== null, static fn (Builder $query) => $query->where('status', $statusFilter->value))
            ->when($genreFilter !== null && $genreFilter !== '', static fn (Builder $query) => $query->whereJsonContains('genres', $genreFilter))
            ->when($cinemaId !== null, static function (Builder $query) use ($cinemaId): void {
                $query->whereHas('showtimes', static function (Builder $showtimeQuery) use ($cinemaId): void {
                    $showtimeQuery->active()->whereHas('studio', static function (Builder $studioQuery) use ($cinemaId): void {
                        $studioQuery->where('is_active', true)
                            ->where('cinema_id', $cinemaId)
                            ->whereHas('cinema', static fn (Builder $cinemaQuery) => $cinemaQuery->where('is_active', true));
                    });
                });
            })
            ->when($searchTerm !== '', static function (Builder $query) use ($escapedSearch): void {
                $like = "%{$escapedSearch}%";

                $query->where(static function (Builder $inner) use ($like): void {
                    $inner->where('title', 'like', $like)
                        ->orWhere('genres', 'like', $like)
                        ->orWhereHas('movieCasts', static function (Builder $castQuery) use ($like): void {
                            $castQuery->where('actor_name', 'like', $like)
                                ->orWhere('role_name', 'like', $like);
                        })
                        ->orWhereHas('showtimes', static function (Builder $showtimeQuery) use ($like): void {
                            $showtimeQuery->active()->whereHas('studio', static function (Builder $studioQuery) use ($like): void {
                                $studioQuery->where('is_active', true)
                                    ->whereHas('cinema', static function (Builder $cinemaQuery) use ($like): void {
                                        $cinemaQuery->where('is_active', true)
                                            ->where(static function (Builder $cinemaMatch) use ($like): void {
                                                $cinemaMatch->where('name', 'like', $like)
                                                    ->orWhere('city', 'like', $like);
                                            });
                                    });
                            });
                        });
                });
            })
            ->with([
                'movieCasts:id,movie_id,actor_name,role_name,avatar_path,sort_order',
                'showtimes' => static function (Relation $relation): void {
                    $relation->where('status', 'active')
                        ->whereHas('studio', static function (Builder $studioQuery): void {
                            $studioQuery->where('is_active', true)
                                ->whereHas('cinema', static fn (Builder $cinemaQuery) => $cinemaQuery->where('is_active', true));
                        })
                        ->with('studio.cinema:id,name,city')
                        ->select(['id', 'movie_id', 'studio_id']);
                },
            ])
            ->orderByRaw("CASE WHEN status = 'now_playing' THEN 0 ELSE 1 END")
            ->latest('id')
            ->get()
            ->map(fn (Movie $movie): array => $this->serializeMovie($movie))
            ->values()
            ->all();
    }

    /**
     * @return array{
     *     id: int,
     *     title: string,
     *     slug: string,
     *     release_year: int|null,
     *     release_date: string|null,
     *     duration_minutes: int|null,
     *     synopsis: string|null,
     *     poster_url: string|null,
     *     trailer_youtube_id: string|null,
     *     genres: array<int, string>,
     *     status: string,
     *     status_label: string,
     *     casts: array<int, array{id: int, actor_name: string, role_name: string|null, avatar_url: string|null}>,
     *     cinemas: array<int, array{id: int, name: string, city: string}>
     * }
     */
    private function serializeMovie(Movie $movie): array
    {
        /** @var array<int, string> $genres */
        $genres = collect($movie->genres ?? [])
            ->map(static fn (string $genre): string => trim($genre))
            ->filter(static fn (string $genre): bool => $genre !== '')
            ->values()
            ->all();

        $casts = $movie->movieCasts
            ->map(static fn (MovieCast $cast): array => [
                'id' => $cast->id,
                'actor_name' => $cast->actor_name,
                'role_name' => $cast->role_name,
                'avatar_url' => $cast->avatar_url,
            ])
            ->values()
            ->all();

        $cinemas = $movie->showtimes
            ->map(static fn (Showtime $showtime): Cinema => $showtime->studio->cinema)
            ->unique('id')
            ->sortBy('name')
            ->map(static fn (Cinema $cinema): array => [
                'id' => $cinema->id,
                'name' => $cinema->name,
                'city' => $cinema->city,
            ])
            ->values()
            ->all();

        return [
            'id' => $movie->id,
            'title' => $movie->title,
            'slug' => $movie->slug,
            'release_year' => $movie->release_year,
            'release_date' => $movie->release_date?->toDateString(),
            'duration_minutes' => $movie->duration_minutes,
            'synopsis' => $movie->synopsis,
            'poster_url' => $movie->poster_url,
            'trailer_youtube_id' => $movie->trailer_youtube_id,
            'genres' => $genres,
            'status' => $movie->status->value,
            'status_label' => $movie->status->label(),
            'casts' => $casts,
            'cinemas' => $cinemas,
        ];
    }

    /**
     * @return array<int, string>
     */
    private function availableGenres(): array
    {
        return Movie::query()
            ->whereIn('status', [MovieStatus::NowPlaying->value, MovieStatus::ComingSoon->value])
            ->whereNotNull('genres')
            ->pluck('genres')
            ->flatten()
            ->filter(static fn (mixed $genre): bool => is_string($genre) && trim($genre) !== '')
            ->map(static fn (string $genre): string => trim($genre))
            ->unique()
            ->sort(SORT_NATURAL | SORT_FLAG_CASE)
            ->values()
            ->all();
    }

    /**
     * @param  array<int, string>  $availableGenres
     */
    private function resolveCanonicalGenre(string $rawGenre, array $availableGenres): ?string
    {
        if ($rawGenre === '') {
            return null;
        }

        foreach ($availableGenres as $genre) {
            if (mb_strtolower($genre) === mb_strtolower($rawGenre)) {
                return $genre;
            }
        }

        return $rawGenre;
    }

    private function escapeLike(string $value): string
    {
        return str_replace(['\\', '%', '_'], ['\\\\', '\\%', '\\_'], $value);
    }
}
