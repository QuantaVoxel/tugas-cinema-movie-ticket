<?php

namespace App\Http\Controllers\Customer;

use App\Enums\MovieStatus;
use App\Enums\ShowtimeStatus;
use App\Http\Controllers\Controller;
use App\Models\Cinema;
use App\Models\Showtime;
use Illuminate\Database\Eloquent\Builder;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Validation\Rule;
use Inertia\Inertia;
use Inertia\Response;

class LocationController extends Controller
{
    public function index(Request $request): Response
    {
        $selectedCity = is_string($request->query('city')) ? trim($request->query('city')) : '';

        $activeMoviesCountByCinema = Showtime::query()
            ->where('showtimes.status', ShowtimeStatus::Active->value)
            ->join('studios', 'studios.id', '=', 'showtimes.studio_id')
            ->join('movies', 'movies.id', '=', 'showtimes.movie_id')
            ->where('studios.is_active', true)
            ->where('movies.status', MovieStatus::NowPlaying->value)
            ->selectRaw('studios.cinema_id as cinema_id, COUNT(DISTINCT showtimes.movie_id) as aggregate')
            ->groupBy('studios.cinema_id')
            ->pluck('aggregate', 'cinema_id');

        $allActiveCinemas = Cinema::query()
            ->active()
            ->withCount([
                'studios' => static fn (Builder $query) => $query->where('is_active', true),
            ])
            ->orderBy('city')
            ->orderBy('name')
            ->get();

        /** @var list<string> $cities */
        $cities = $allActiveCinemas
            ->pluck('city')
            ->filter(static fn (mixed $city): bool => is_string($city) && trim($city) !== '')
            ->map(static fn (string $city): string => trim($city))
            ->unique()
            ->sort()
            ->values()
            ->all();

        $cinemas = $allActiveCinemas
            ->when($selectedCity !== '', static fn ($collection) => $collection->filter(
                static fn (Cinema $cinema): bool => mb_strtolower($cinema->city) === mb_strtolower($selectedCity),
            ))
            ->map(static function (Cinema $cinema) use ($activeMoviesCountByCinema): array {
                $studiosCount = (int) ($cinema->getAttribute('studios_count') ?? 0);
                $activeMoviesCount = (int) ($activeMoviesCountByCinema[$cinema->id] ?? 0);

                return [
                    'id' => $cinema->id,
                    'name' => $cinema->name,
                    'slug' => $cinema->slug,
                    'city' => $cinema->city,
                    'address' => $cinema->address,
                    'timezone' => $cinema->timezone,
                    'studios_count' => $studiosCount,
                    'active_movies_count' => $activeMoviesCount,
                ];
            })
            ->values()
            ->all();

        return Inertia::render('customer/Locations', [
            'cinemas' => $cinemas,
            'cities' => $cities,
            'filters' => [
                'city' => $selectedCity,
            ],
        ]);
    }

    public function select(Request $request): RedirectResponse
    {
        $validated = $request->validate([
            'cinema_id' => [
                'required',
                'integer',
                Rule::exists(Cinema::class, 'id')->where('is_active', true),
            ],
        ]);

        $cinema = Cinema::query()
            ->active()
            ->findOrFail((int) $validated['cinema_id']);

        $request->session()->put('active_cinema_id', $cinema->id);

        return redirect()
            ->route('home')
            ->with('success', "Lokasi bioskop diubah ke {$cinema->name}.");
    }
}
