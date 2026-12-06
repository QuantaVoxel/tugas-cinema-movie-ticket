<?php

namespace App\Http\Controllers\Customer;

use App\Enums\MovieStatus;
use App\Http\Controllers\Controller;
use App\Models\Cinema;
use App\Models\Movie;
use App\Models\MovieCast;
use App\Models\Showtime;
use App\Models\User;
use App\Services\SeatMapBuilder;
use Illuminate\Database\Eloquent\Builder;
use Illuminate\Http\Request;
use Illuminate\Support\Carbon;
use Illuminate\Support\Collection;
use Inertia\Inertia;
use Inertia\Response;

class BookingPageController extends Controller
{
    public function __construct(
        private readonly SeatMapBuilder $seatMapBuilder,
    ) {}

    public function __invoke(Request $request): Response
    {
        $requestedCinemaId = $this->parsePositiveInt($request->query('cinema'));
        $requestedMovieId = $this->parsePositiveInt($request->query('movie'));
        $requestedShowtimeId = $this->parsePositiveInt($request->query('showtime'));
        $requestedDate = $this->parseDateString($request->query('date'));

        /** @var Collection<int, Cinema> $cinemas */
        $cinemas = Cinema::query()
            ->active()
            ->orderBy('id')
            ->get(['id', 'name', 'city', 'timezone']);

        $requestedShowtime = $requestedShowtimeId !== null
            ? $this->findValidUpcomingShowtime($requestedShowtimeId)
            : null;

        $activeCinema = $this->resolveActiveCinema(
            request: $request,
            cinemas: $cinemas,
            requestedCinemaId: $requestedCinemaId,
            requestedMovieId: $requestedMovieId,
            requestedShowtime: $requestedShowtime,
        );

        if (! $activeCinema instanceof Cinema) {
            $todayLocal = Carbon::now('Asia/Jakarta')->startOfDay();

            return Inertia::render('customer/BookingHome', [
                'cinemas' => [],
                'activeCinema' => null,
                'movies' => [],
                'activeMovie' => null,
                'dateChips' => $this->buildEmptyDateChips($todayLocal),
                'todayLabel' => $todayLocal->format('l, F, j'),
                'showtimesForDate' => [],
                'activeShowtime' => null,
                'seatMap' => [],
            ]);
        }

        $timezone = $activeCinema->timezone ?: 'Asia/Jakarta';
        $todayLocal = Carbon::now($timezone)->startOfDay();
        $todayLabel = $todayLocal->format('l, F, j');

        /** @var Collection<int, Movie> $moviesWithShowtimes */
        $moviesWithShowtimes = Movie::query()
            ->nowPlaying()
            ->whereHas('showtimes', static function (Builder $showtimeQuery) use ($activeCinema): void {
                $showtimeQuery->active()
                    ->where('starts_at', '>', now())
                    ->whereHas('studio', static fn (Builder $studioQuery) => $studioQuery
                        ->where('is_active', true)
                        ->where('cinema_id', $activeCinema->id));
            })
            ->orderBy('id')
            ->get([
                'id',
                'title',
                'slug',
                'poster_path',
                'trailer_thumbnail_url',
                'duration_minutes',
                'genres',
                'synopsis',
                'trailer_youtube_id',
            ]);

        $movies = $moviesWithShowtimes;

        if ($movies->isEmpty()) {
            $movies = Movie::query()
                ->nowPlaying()
                ->orderBy('id')
                ->get([
                    'id',
                    'title',
                    'slug',
                    'poster_path',
                    'trailer_thumbnail_url',
                    'duration_minutes',
                    'genres',
                    'synopsis',
                    'trailer_youtube_id',
                ]);
        }

        $activeMovie = $this->resolveActiveMovie(
            movies: $movies,
            moviesWithShowtimes: $moviesWithShowtimes,
            requestedMovieId: $requestedMovieId,
            requestedCinemaId: $requestedCinemaId,
            requestedShowtime: $requestedShowtime,
            activeCinema: $activeCinema,
        );

        if ($activeMovie instanceof Movie && ! $movies->contains('id', $activeMovie->id)) {
            $movies = $movies->prepend($activeMovie);
        }

        if (! $activeMovie instanceof Movie) {
            return Inertia::render('customer/BookingHome', [
                'cinemas' => $this->serializeCinemas($cinemas),
                'activeCinema' => $this->serializeCinema($activeCinema),
                'movies' => [],
                'activeMovie' => null,
                'dateChips' => $this->buildEmptyDateChips($todayLocal),
                'todayLabel' => $todayLabel,
                'showtimesForDate' => [],
                'activeShowtime' => null,
                'seatMap' => [],
            ]);
        }

        $activeMovie->load([
            'movieCasts' => static fn ($query) => $query
                ->select(['id', 'movie_id', 'actor_name', 'role_name', 'avatar_path', 'sort_order'])
                ->orderBy('sort_order')
                ->orderBy('id'),
        ]);

        /** @var Collection<int, string> $availableDates */
        $availableDates = Showtime::query()
            ->active()
            ->where('movie_id', $activeMovie->id)
            ->where('starts_at', '>', now())
            ->whereHas('studio', static fn (Builder $studioQuery) => $studioQuery
                ->where('is_active', true)
                ->where('cinema_id', $activeCinema->id))
            ->orderBy('show_date')
            ->get(['show_date'])
            ->map(static fn (Showtime $showtime): string => $showtime->show_date->toDateString())
            ->unique()
            ->values();

        $inferredDate = $requestedDate;
        if (
            $inferredDate === null
            && $requestedShowtime instanceof Showtime
            && $requestedShowtime->movie_id === $activeMovie->id
            && $requestedShowtime->studio->cinema_id === $activeCinema->id
        ) {
            $inferredDate = $requestedShowtime->show_date->toDateString();
        }

        $windowStart = $this->resolveWindowStart(
            todayLocal: $todayLocal,
            requestedDate: $inferredDate,
            availableDates: $availableDates,
        );

        $windowDates = collect(range(0, 8))
            ->map(static fn (int $offset): Carbon => $windowStart->copy()->addDays($offset));

        $activeDate = $this->resolveActiveDate(
            windowDates: $windowDates,
            requestedDate: $inferredDate,
            availableDates: $availableDates,
            fallbackDate: $windowStart->toDateString(),
        );

        $dateChips = $windowDates
            ->map(static function (Carbon $day) use ($availableDates, $activeDate): array {
                $dateString = $day->toDateString();

                return [
                    'date' => $dateString,
                    'day_number' => $day->format('j'),
                    'weekday_short' => $day->format('D'),
                    'has_showtimes' => $availableDates->contains($dateString),
                    'is_active' => $dateString === $activeDate,
                ];
            })
            ->values()
            ->all();

        /** @var Collection<int, Showtime> $showtimesForDateCollection */
        $showtimesForDateCollection = Showtime::query()
            ->active()
            ->where('movie_id', $activeMovie->id)
            ->whereDate('show_date', $activeDate)
            ->where('starts_at', '>', now())
            ->whereHas('studio', static fn (Builder $studioQuery) => $studioQuery
                ->where('is_active', true)
                ->where('cinema_id', $activeCinema->id))
            ->with('studio:id,cinema_id,name')
            ->orderBy('starts_at')
            ->get([
                'id',
                'movie_id',
                'studio_id',
                'show_date',
                'starts_at',
                'regular_price',
                'vip_price',
                'status',
            ]);

        $activeShowtimeModel = $requestedShowtimeId !== null
            ? $showtimesForDateCollection->firstWhere('id', $requestedShowtimeId)
            : null;
        $activeShowtimeModel ??= $showtimesForDateCollection->first();

        $showtimesForDate = $showtimesForDateCollection
            ->map(static function (Showtime $showtime) use ($timezone, $activeShowtimeModel): array {
                $localStart = $showtime->starts_at->copy()->setTimezone($timezone);

                return [
                    'id' => $showtime->id,
                    'starts_at_time' => $localStart->format('H:i'),
                    'studio_name' => $showtime->studio->name,
                    'regular_price' => $showtime->regular_price,
                    'vip_price' => $showtime->vip_price,
                    'is_active' => $activeShowtimeModel instanceof Showtime && $showtime->id === $activeShowtimeModel->id,
                ];
            })
            ->values()
            ->all();

        $activeShowtimePayload = null;
        $seatMap = [];

        if ($activeShowtimeModel instanceof Showtime) {
            $localStart = $activeShowtimeModel->starts_at->copy()->setTimezone($timezone);

            $activeShowtimePayload = [
                'id' => $activeShowtimeModel->id,
                'starts_at_time' => $localStart->format('H:i'),
                'short_date' => $localStart->format('d.m.y'),
                'cinema_name' => $activeCinema->name,
                'studio_name' => $activeShowtimeModel->studio->name,
                'max_seats_per_booking' => max(1, (int) config('cinema.max_seats_per_booking', 6)),
            ];

            $seatMap = $this->seatMapBuilder->build($activeShowtimeModel);
        }

        return Inertia::render('customer/BookingHome', [
            'cinemas' => $this->serializeCinemas($cinemas),
            'activeCinema' => $this->serializeCinema($activeCinema),
            'movies' => $movies
                ->map(static fn (Movie $movie): array => [
                    'id' => $movie->id,
                    'title' => $movie->title,
                    'slug' => $movie->slug,
                    'poster_url' => $movie->poster_url ?? '',
                ])
                ->values()
                ->all(),
            'activeMovie' => $this->serializeActiveMovie($activeMovie),
            'dateChips' => $dateChips,
            'todayLabel' => $todayLabel,
            'showtimesForDate' => $showtimesForDate,
            'activeShowtime' => $activeShowtimePayload,
            'seatMap' => $seatMap,
        ]);
    }

    private function parsePositiveInt(mixed $value): ?int
    {
        if (! is_scalar($value) || ! is_numeric((string) $value)) {
            return null;
        }

        $parsed = (int) $value;

        return $parsed > 0 ? $parsed : null;
    }

    private function parseDateString(mixed $value): ?string
    {
        if (! is_string($value)) {
            return null;
        }

        $trimmed = trim($value);
        if (! preg_match('/^\d{4}-\d{2}-\d{2}$/', $trimmed)) {
            return null;
        }

        $parsed = Carbon::createFromFormat('Y-m-d', $trimmed);
        if (! $parsed instanceof Carbon || $parsed->format('Y-m-d') !== $trimmed) {
            return null;
        }

        return $trimmed;
    }

    private function findValidUpcomingShowtime(int $showtimeId): ?Showtime
    {
        return Showtime::query()
            ->active()
            ->where('starts_at', '>', now())
            ->whereHas('studio', static function (Builder $studioQuery): void {
                $studioQuery->where('is_active', true)
                    ->whereHas('cinema', static fn (Builder $cinemaQuery) => $cinemaQuery->where('is_active', true));
            })
            ->whereHas('movie', static fn (Builder $movieQuery) => $movieQuery->where('status', MovieStatus::NowPlaying->value))
            ->with([
                'studio:id,cinema_id,name',
                'studio.cinema:id,name,city,timezone',
                'movie:id,title,slug,poster_path,trailer_thumbnail_url,duration_minutes,genres,synopsis,trailer_youtube_id',
            ])
            ->find($showtimeId);
    }

    /**
     * @param  Collection<int, Cinema>  $cinemas
     */
    private function resolveActiveCinema(
        Request $request,
        Collection $cinemas,
        ?int $requestedCinemaId,
        ?int $requestedMovieId,
        ?Showtime $requestedShowtime,
    ): ?Cinema {
        if ($cinemas->isEmpty()) {
            return null;
        }

        if ($requestedCinemaId !== null) {
            $explicitCinema = $cinemas->firstWhere('id', $requestedCinemaId);
            if ($explicitCinema instanceof Cinema) {
                return $explicitCinema;
            }
        }

        if ($requestedShowtime instanceof Showtime) {
            $showtimeCinema = $cinemas->firstWhere('id', $requestedShowtime->studio->cinema_id);
            if ($showtimeCinema instanceof Cinema) {
                return $showtimeCinema;
            }
        }

        $user = $request->user();
        $sessionCinemaId = $request->hasSession() ? $request->session()->get('active_cinema_id') : null;
        $candidateId = is_numeric($sessionCinemaId)
            ? (int) $sessionCinemaId
            : ($user instanceof User ? $user->default_cinema_id : null);

        $candidateCinema = $candidateId !== null ? $cinemas->firstWhere('id', $candidateId) : null;

        if ($requestedMovieId !== null) {
            if (
                $candidateCinema instanceof Cinema
                && $this->cinemaHasUpcomingShowtimes($candidateCinema->id, $requestedMovieId)
            ) {
                return $candidateCinema;
            }

            $movieCinemaId = Cinema::query()
                ->active()
                ->whereHas('studios', static function (Builder $studioQuery) use ($requestedMovieId): void {
                    $studioQuery->where('is_active', true)
                        ->whereHas('showtimes', static fn (Builder $showtimeQuery) => $showtimeQuery
                            ->active()
                            ->where('movie_id', $requestedMovieId)
                            ->where('starts_at', '>', now()));
                })
                ->orderBy('id')
                ->value('id');

            if (is_numeric($movieCinemaId)) {
                $matched = $cinemas->firstWhere('id', (int) $movieCinemaId);
                if ($matched instanceof Cinema) {
                    return $matched;
                }
            }
        }

        if ($candidateCinema instanceof Cinema) {
            return $candidateCinema;
        }

        $firstCinemaWithShowtimesId = Cinema::query()
            ->active()
            ->whereHas('studios', static function (Builder $studioQuery): void {
                $studioQuery->where('is_active', true)
                    ->whereHas('showtimes', static fn (Builder $showtimeQuery) => $showtimeQuery
                        ->active()
                        ->where('starts_at', '>', now())
                        ->whereHas('movie', static fn (Builder $movieQuery) => $movieQuery
                            ->where('status', MovieStatus::NowPlaying->value)));
            })
            ->orderBy('id')
            ->value('id');

        if (is_numeric($firstCinemaWithShowtimesId)) {
            $matched = $cinemas->firstWhere('id', (int) $firstCinemaWithShowtimesId);
            if ($matched instanceof Cinema) {
                return $matched;
            }
        }

        return $cinemas->first();
    }

    private function cinemaHasUpcomingShowtimes(int $cinemaId, int $movieId): bool
    {
        return Showtime::query()
            ->active()
            ->where('movie_id', $movieId)
            ->where('starts_at', '>', now())
            ->whereHas('studio', static fn (Builder $studioQuery) => $studioQuery
                ->where('is_active', true)
                ->where('cinema_id', $cinemaId))
            ->exists();
    }

    /**
     * @param  Collection<int, Movie>  $movies
     * @param  Collection<int, Movie>  $moviesWithShowtimes
     */
    private function resolveActiveMovie(
        Collection $movies,
        Collection $moviesWithShowtimes,
        ?int $requestedMovieId,
        ?int $requestedCinemaId,
        ?Showtime $requestedShowtime,
        Cinema $activeCinema,
    ): ?Movie {
        if ($requestedMovieId !== null) {
            $matchedInCinema = $moviesWithShowtimes->firstWhere('id', $requestedMovieId);
            if ($matchedInCinema instanceof Movie) {
                return $matchedInCinema;
            }

            if ($requestedCinemaId === null || $moviesWithShowtimes->isEmpty()) {
                $explicitMovie = Movie::query()
                    ->nowPlaying()
                    ->whereKey($requestedMovieId)
                    ->first([
                        'id',
                        'title',
                        'slug',
                        'poster_path',
                        'trailer_thumbnail_url',
                        'duration_minutes',
                        'genres',
                        'synopsis',
                        'trailer_youtube_id',
                    ]);

                if ($explicitMovie instanceof Movie) {
                    return $explicitMovie;
                }
            }
        }

        if ($requestedShowtime instanceof Showtime && $requestedShowtime->studio->cinema_id === $activeCinema->id) {
            $fromShowtime = $movies->firstWhere('id', $requestedShowtime->movie_id);
            if ($fromShowtime instanceof Movie) {
                return $fromShowtime;
            }
        }

        return $movies->first();
    }

    /**
     * @param  Collection<int, string>  $availableDates
     */
    private function resolveWindowStart(
        Carbon $todayLocal,
        ?string $requestedDate,
        Collection $availableDates,
    ): Carbon {
        $windowEnd = $todayLocal->copy()->addDays(8);

        if ($requestedDate !== null) {
            $requested = Carbon::createFromFormat('Y-m-d', $requestedDate, $todayLocal->getTimezone())?->startOfDay();

            if ($requested instanceof Carbon) {
                if ($requested->lt($todayLocal)) {
                    return $requested;
                }

                if ($requested->gt($windowEnd)) {
                    $shifted = $requested->copy()->subDays(4);

                    return $shifted->lt($todayLocal) ? $todayLocal->copy() : $shifted;
                }

                return $todayLocal->copy();
            }
        }

        if ($availableDates->isNotEmpty()) {
            $hasDateInDefaultWindow = $availableDates->contains(
                static fn (string $date): bool => $date >= $todayLocal->toDateString() && $date <= $windowEnd->toDateString(),
            );

            if (! $hasDateInDefaultWindow) {
                $firstAvailable = Carbon::createFromFormat('Y-m-d', (string) $availableDates->first(), $todayLocal->getTimezone())?->startOfDay();
                if ($firstAvailable instanceof Carbon) {
                    return $firstAvailable;
                }
            }
        }

        return $todayLocal->copy();
    }

    /**
     * @param  Collection<int, Carbon>  $windowDates
     * @param  Collection<int, string>  $availableDates
     */
    private function resolveActiveDate(
        Collection $windowDates,
        ?string $requestedDate,
        Collection $availableDates,
        string $fallbackDate,
    ): string {
        $windowDateStrings = $windowDates->map(static fn (Carbon $day): string => $day->toDateString());

        if ($requestedDate !== null && $windowDateStrings->contains($requestedDate)) {
            return $requestedDate;
        }

        $firstWithShowtime = $windowDateStrings->first(
            static fn (string $date): bool => $availableDates->contains($date),
        );

        return is_string($firstWithShowtime) ? $firstWithShowtime : $fallbackDate;
    }

    /**
     * @return array<int, array{date: string, day_number: string, weekday_short: string, has_showtimes: bool, is_active: bool}>
     */
    private function buildEmptyDateChips(Carbon $todayLocal): array
    {
        return collect(range(0, 8))
            ->map(static function (int $offset) use ($todayLocal): array {
                $day = $todayLocal->copy()->addDays($offset);

                return [
                    'date' => $day->toDateString(),
                    'day_number' => $day->format('j'),
                    'weekday_short' => $day->format('D'),
                    'has_showtimes' => false,
                    'is_active' => $offset === 0,
                ];
            })
            ->values()
            ->all();
    }

    /**
     * @param  Collection<int, Cinema>  $cinemas
     * @return array<int, array{id: int, name: string, city: string}>
     */
    private function serializeCinemas(Collection $cinemas): array
    {
        return $cinemas
            ->map(fn (Cinema $cinema): array => $this->serializeCinema($cinema))
            ->values()
            ->all();
    }

    /**
     * @return array{id: int, name: string, city: string}
     */
    private function serializeCinema(Cinema $cinema): array
    {
        return [
            'id' => $cinema->id,
            'name' => $cinema->name,
            'city' => $cinema->city,
        ];
    }

    /**
     * @return array{
     *     id: int,
     *     title: string,
     *     duration_minutes: int,
     *     genres: array<int, string>,
     *     synopsis: string,
     *     poster_url: string,
     *     trailer_youtube_id: string|null,
     *     casts: array<int, array{id: int, actor_name: string, role_name: string|null, avatar_url: string|null}>,
     * }
     */
    private function serializeActiveMovie(Movie $movie): array
    {
        /** @var array<int, string> $genres */
        $genres = collect($movie->genres ?? [])
            ->map(static fn (string $genre): string => trim($genre))
            ->filter(static fn (string $genre): bool => $genre !== '')
            ->values()
            ->all();

        /** @var array<int, array{id: int, actor_name: string, role_name: string|null, avatar_url: string|null}> $casts */
        $casts = $movie->movieCasts
            ->map(static fn (MovieCast $cast): array => [
                'id' => $cast->id,
                'actor_name' => $cast->actor_name,
                'role_name' => $cast->role_name,
                'avatar_url' => $cast->avatar_url,
            ])
            ->values()
            ->all();

        return [
            'id' => $movie->id,
            'title' => $movie->title,
            'duration_minutes' => (int) ($movie->duration_minutes ?? 0),
            'genres' => $genres,
            'synopsis' => (string) ($movie->synopsis ?? ''),
            'poster_url' => $movie->poster_url ?? '',
            'trailer_youtube_id' => $movie->trailer_youtube_id,
            'casts' => $casts,
        ];
    }
}
