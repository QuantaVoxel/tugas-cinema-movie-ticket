<?php

namespace App\Http\Controllers\Admin;

use App\Actions\Admin\ResolveSmartMovieImportAction;
use App\Actions\Admin\SaveMovieAction;
use App\Enums\MovieStatus;
use App\Http\Controllers\Controller;
use App\Models\Movie;
use App\Services\Omdb\OmdbClient;
use App\Services\Omdb\OmdbException;
use App\Services\Omdb\OmdbSearchItemDTO;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Validation\ValidationException;

class OmdbController extends Controller
{
    public function search(Request $request, OmdbClient $client): JsonResponse
    {
        $validated = $request->validate([
            'query' => ['required', 'string', 'min:2', 'max:100'],
            'year' => ['nullable', 'integer', 'min:1900', 'max:2100'],
            'page' => ['nullable', 'integer', 'min:1', 'max:100'],
        ]);

        $query = trim((string) $validated['query']);

        if (mb_strlen($query) < 2) {
            throw ValidationException::withMessages([
                'query' => 'Kata kunci pencarian minimal 2 karakter.',
            ]);
        }

        $year = isset($validated['year']) ? (int) $validated['year'] : null;
        $page = isset($validated['page']) ? (int) $validated['page'] : 1;

        try {
            $result = $client->searchMovies($query, $year, $page);
        } catch (OmdbException $exception) {
            return $this->errorResponse($exception);
        }

        $imdbIds = array_values(array_filter(array_map(
            static fn (OmdbSearchItemDTO $dto): string => $dto->imdbId,
            $result['items'],
        )));

        /** @var array<string, int> $existingMoviesByImdb */
        $existingMoviesByImdb = $imdbIds !== []
            ? Movie::query()
                ->whereIn('imdb_id', $imdbIds)
                ->pluck('id', 'imdb_id')
                ->map(static fn (mixed $id): int => (int) $id)
                ->all()
            : [];

        $items = array_map(static function (OmdbSearchItemDTO $dto) use ($existingMoviesByImdb): array {
            $payload = $dto->toArray();
            $existingId = $existingMoviesByImdb[$dto->imdbId] ?? null;
            $payload['already_imported'] = $existingId !== null;
            $payload['existing_movie_id'] = $existingId;

            return $payload;
        }, $result['items']);

        return response()->json([
            'items' => $items,
            'total_results' => $result['total_results'],
            'page' => $page,
        ]);
    }

    public function import(Request $request, ResolveSmartMovieImportAction $resolveSmartImport): JsonResponse
    {
        $validated = $request->validate([
            'imdb_id' => ['required', 'string', 'regex:/^tt\d+$/i'],
            'language' => ['nullable', 'string', 'max:10'],
        ], [
            'imdb_id.regex' => 'Format IMDb ID harus diawali "tt" diikuti angka (contoh: tt4154796).',
        ]);

        $imdbId = strtolower(trim((string) $validated['imdb_id']));
        $language = is_string($validated['language'] ?? null) && trim($validated['language']) !== ''
            ? trim($validated['language'])
            : 'en';

        try {
            $payload = $resolveSmartImport->handle($imdbId, $language);
        } catch (OmdbException $exception) {
            return $this->errorResponse($exception);
        }

        return response()->json([
            'movie' => $payload,
        ]);
    }

    public function quickImport(
        Request $request,
        ResolveSmartMovieImportAction $resolveSmartImport,
        SaveMovieAction $saveMovie,
    ): JsonResponse {
        $validated = $request->validate([
            'imdb_id' => ['required', 'string', 'regex:/^tt\d+$/i'],
            'language' => ['nullable', 'string', 'max:10'],
        ], [
            'imdb_id.regex' => 'Format IMDb ID harus diawali "tt" diikuti angka (contoh: tt4154796).',
        ]);

        $imdbId = strtolower(trim((string) $validated['imdb_id']));
        $language = is_string($validated['language'] ?? null) && trim($validated['language']) !== ''
            ? trim($validated['language'])
            : 'en';

        $existingByImdb = Movie::query()->where('imdb_id', $imdbId)->first(['id', 'title']);

        if ($existingByImdb !== null) {
            return response()->json([
                'message' => "Film \"{$existingByImdb->title}\" (IMDb: {$imdbId}) sudah terdaftar di katalog.",
                'existing_movie_id' => $existingByImdb->id,
            ], 422);
        }

        try {
            $resolved = $resolveSmartImport->handle($imdbId, $language);
        } catch (OmdbException $exception) {
            return $this->errorResponse($exception);
        }

        if ($resolved['already_imported']) {
            return response()->json([
                'message' => 'Film dengan IMDb ID atau KinoCheck ID ini sudah terdaftar di katalog.',
                'existing_movie_id' => $resolved['existing_movie_id'],
            ], 422);
        }

        $casts = array_map(
            static fn (string $actorName, int $index): array => [
                'actor_name' => $actorName,
                'role_name' => null,
                'sort_order' => $index,
            ],
            $resolved['cast_names'],
            array_keys($resolved['cast_names']),
        );

        $movie = $saveMovie->handle(
            validated: [
                'source' => $resolved['source'],
                'kinocheck_id' => $resolved['kinocheck_id'],
                'tmdb_id' => $resolved['tmdb_id'],
                'imdb_id' => $resolved['imdb_id'],
                'title' => $resolved['title'],
                'release_year' => $resolved['release_year'],
                'release_date' => $resolved['release_date'],
                'duration_minutes' => $resolved['duration_minutes'],
                'synopsis' => $resolved['synopsis'],
                'remote_poster_url' => $resolved['omdb_poster_url'],
                'trailer_youtube_id' => $resolved['trailer_youtube_id'],
                'trailer_url' => $resolved['trailer_url'],
                'trailer_thumbnail_url' => $resolved['trailer_thumbnail_url'],
                'genres' => $resolved['genres'],
                'status' => MovieStatus::Draft->value,
                'casts' => $casts,
            ],
            actor: $request->user(),
        );

        return response()->json([
            'message' => "Film \"{$movie->title}\" berhasil diimpor sebagai Draft.",
            'kinocheck_found' => $resolved['kinocheck_found'],
            'kinocheck_notice' => $resolved['kinocheck_notice'],
            'movie' => [
                'id' => $movie->id,
                'source' => $movie->source->value,
                'kinocheck_id' => $movie->kinocheck_id,
                'tmdb_id' => $movie->tmdb_id,
                'imdb_id' => $movie->imdb_id,
                'title' => $movie->title,
                'slug' => $movie->slug,
                'status' => $movie->status->value,
                'poster_path' => $movie->poster_path,
                'poster_url' => $movie->poster_url,
                'casts_count' => $movie->movieCasts->count(),
            ],
        ], 201);
    }

    private function errorResponse(OmdbException $exception): JsonResponse
    {
        return response()->json([
            'message' => $exception->getMessage(),
            'fallback_manual' => true,
            'rate_limited' => $exception->isRateLimited(),
            'not_found' => $exception->isNotFound(),
        ], $exception->httpStatusCode());
    }
}
