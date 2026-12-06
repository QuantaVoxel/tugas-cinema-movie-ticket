<?php

namespace App\Http\Controllers\Admin;

use App\Actions\Admin\SaveMovieAction;
use App\Enums\MovieSource;
use App\Enums\MovieStatus;
use App\Http\Controllers\Controller;
use App\Http\Requests\Admin\StoreMovieRequest;
use App\Http\Requests\Admin\UpdateMovieRequest;
use App\Models\Movie;
use App\Models\MovieCast;
use App\Services\Storage\MediaStorageService;
use Illuminate\Database\Eloquent\Builder;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Http\UploadedFile;
use Illuminate\Support\Facades\DB;
use Inertia\Inertia;
use Inertia\Response;

class MovieController extends Controller
{
    public function index(Request $request): Response
    {
        $search = trim((string) $request->query('search', ''));
        $statusFilter = MovieStatus::tryFrom((string) $request->query('status', ''));
        $sourceFilter = MovieSource::tryFrom((string) $request->query('source', ''));

        $movies = Movie::query()
            ->with('movieCasts')
            ->withCount(['movieCasts', 'showtimes'])
            ->when($search !== '', function (Builder $query) use ($search): void {
                $query->where(function (Builder $inner) use ($search): void {
                    $inner->where('title', 'like', "%{$search}%")
                        ->orWhere('imdb_id', 'like', "%{$search}%")
                        ->orWhere('kinocheck_id', 'like', "%{$search}%");

                    if (ctype_digit($search)) {
                        $inner->orWhere('tmdb_id', (int) $search);
                    }
                });
            })
            ->when($statusFilter !== null, fn (Builder $query) => $query->where('status', $statusFilter))
            ->when($sourceFilter !== null, fn (Builder $query) => $query->where('source', $sourceFilter))
            ->latest('id')
            ->paginate(12)
            ->withQueryString()
            ->through(fn (Movie $movie): array => $this->serializeMovie($movie, includeCasts: true));

        /** @var array<string, int|string> $rawCounts */
        $rawCounts = Movie::query()
            ->selectRaw('status, COUNT(*) as aggregate')
            ->groupBy('status')
            ->pluck('aggregate', 'status')
            ->all();

        $counts = [
            'total' => array_sum(array_map('intval', $rawCounts)),
            'now_playing' => (int) ($rawCounts[MovieStatus::NowPlaying->value] ?? 0),
            'coming_soon' => (int) ($rawCounts[MovieStatus::ComingSoon->value] ?? 0),
            'draft' => (int) ($rawCounts[MovieStatus::Draft->value] ?? 0),
        ];

        return Inertia::render('admin/movies/Index', [
            'movies' => $movies,
            'filters' => [
                'search' => $search,
                'status' => $statusFilter instanceof MovieStatus ? $statusFilter->value : '',
                'source' => $sourceFilter instanceof MovieSource ? $sourceFilter->value : '',
            ],
            'stats' => $counts,
            'statusOptions' => $this->statusOptions(),
            'sourceOptions' => $this->sourceOptions(),
        ]);
    }

    public function create(): Response
    {
        return Inertia::render('admin/movies/Form', [
            'movie' => null,
            'statusOptions' => $this->statusOptions(),
            'sourceOptions' => $this->sourceOptions(),
        ]);
    }

    public function store(StoreMovieRequest $request, SaveMovieAction $saveMovie): RedirectResponse
    {
        $posterFile = $request->file('poster');

        $movie = $saveMovie->handle(
            validated: $request->validated(),
            posterFile: $posterFile instanceof UploadedFile ? $posterFile : null,
            castAvatarFiles: $this->extractCastAvatarFiles($request),
            actor: $request->user(),
        );

        return redirect()
            ->route('admin.movies.index')
            ->with('success', "Film \"{$movie->title}\" berhasil ditambahkan.");
    }

    public function edit(Movie $movie): Response
    {
        $movie->load('movieCasts')->loadCount(['movieCasts', 'showtimes']);

        return Inertia::render('admin/movies/Form', [
            'movie' => $this->serializeMovie($movie, includeCasts: true),
            'statusOptions' => $this->statusOptions(),
            'sourceOptions' => $this->sourceOptions(),
        ]);
    }

    public function update(UpdateMovieRequest $request, Movie $movie, SaveMovieAction $saveMovie): RedirectResponse
    {
        $posterFile = $request->file('poster');

        $updatedMovie = $saveMovie->handle(
            validated: $request->validated(),
            posterFile: $posterFile instanceof UploadedFile ? $posterFile : null,
            castAvatarFiles: $this->extractCastAvatarFiles($request),
            movie: $movie,
            actor: $request->user(),
        );

        return redirect()
            ->route('admin.movies.index')
            ->with('success', "Film \"{$updatedMovie->title}\" berhasil diperbarui.");
    }

    public function destroy(Movie $movie, MediaStorageService $mediaStorage): RedirectResponse
    {
        if ($movie->showtimes()->exists()) {
            return back()->with('error', 'Film tidak dapat dihapus karena masih terikat jadwal tayang.');
        }

        /** @var array<int, string> $mediaPaths */
        $mediaPaths = array_values(array_filter([
            $movie->poster_path,
            ...$movie->movieCasts()->pluck('avatar_path')->filter(fn (mixed $path): bool => is_string($path))->all(),
        ], static fn (?string $path): bool => $path !== null && $path !== ''));

        $title = $movie->title;

        DB::transaction(static function () use ($movie): void {
            $movie->delete();
        });

        foreach ($mediaPaths as $path) {
            $mediaStorage->deletePublic($path);
        }

        return redirect()
            ->route('admin.movies.index')
            ->with('success', "Film \"{$title}\" berhasil dihapus.");
    }

    /**
     * @return array<int, UploadedFile|null>
     */
    private function extractCastAvatarFiles(Request $request): array
    {
        $castsInput = $request->input('casts');

        if (! is_array($castsInput)) {
            return [];
        }

        /** @var array<int, UploadedFile|null> $avatarFiles */
        $avatarFiles = [];

        foreach (array_keys($castsInput) as $index) {
            $file = $request->file("casts.{$index}.avatar");

            if ($file instanceof UploadedFile) {
                $avatarFiles[(int) $index] = $file;
            }
        }

        return $avatarFiles;
    }

    /**
     * @return array<string, mixed>
     */
    private function serializeMovie(Movie $movie, bool $includeCasts = false): array
    {
        $payload = [
            'id' => $movie->id,
            'source' => $movie->source->value,
            'kinocheck_id' => $movie->kinocheck_id,
            'tmdb_id' => $movie->tmdb_id,
            'imdb_id' => $movie->imdb_id,
            'title' => $movie->title,
            'slug' => $movie->slug,
            'release_year' => $movie->release_year,
            'release_date' => $movie->release_date?->format('Y-m-d'),
            'duration_minutes' => $movie->duration_minutes,
            'synopsis' => $movie->synopsis,
            'poster_path' => $movie->poster_path,
            'poster_url' => $movie->poster_url,
            'trailer_youtube_id' => $movie->trailer_youtube_id,
            'trailer_url' => $movie->trailer_url,
            'trailer_thumbnail_url' => $movie->trailer_thumbnail_url,
            'genres' => $movie->genres ?? [],
            'status' => $movie->status->value,
            'casts_count' => (int) ($movie->movie_casts_count ?? 0),
            'showtimes_count' => (int) ($movie->showtimes_count ?? 0),
            'created_at' => $movie->created_at?->toISOString(),
            'updated_at' => $movie->updated_at?->toISOString(),
        ];

        if ($includeCasts) {
            $payload['casts'] = $movie->movieCasts
                ->map(static fn (MovieCast $cast): array => [
                    'id' => $cast->id,
                    'movie_id' => $cast->movie_id,
                    'actor_name' => $cast->actor_name,
                    'role_name' => $cast->role_name,
                    'avatar_path' => $cast->avatar_path,
                    'avatar_url' => $cast->avatar_url,
                    'sort_order' => $cast->sort_order,
                ])
                ->values()
                ->all();
        }

        return $payload;
    }

    /**
     * @return array<int, array{value: string, label: string}>
     */
    private function statusOptions(): array
    {
        return array_map(
            static fn (MovieStatus $status): array => [
                'value' => $status->value,
                'label' => $status->label(),
            ],
            MovieStatus::cases(),
        );
    }

    /**
     * @return array<int, array{value: string, label: string}>
     */
    private function sourceOptions(): array
    {
        return array_map(
            static fn (MovieSource $source): array => [
                'value' => $source->value,
                'label' => $source->label(),
            ],
            MovieSource::cases(),
        );
    }
}
