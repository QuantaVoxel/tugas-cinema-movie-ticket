<?php

namespace App\Actions\Admin;

use App\Enums\MovieSource;
use App\Models\Movie;
use App\Services\KinoCheck\KinoCheckClient;
use App\Services\KinoCheck\MovieMetadataDTO;
use App\Services\Omdb\OmdbClient;
use App\Services\Omdb\OmdbException;
use App\Services\Omdb\OmdbMovieDetailDTO;
use Illuminate\Database\Eloquent\Builder;
use Illuminate\Http\Client\ConnectionException;
use Illuminate\Http\Client\PendingRequest;
use Illuminate\Http\Client\Pool;
use Illuminate\Http\Client\RequestException;
use Illuminate\Http\Client\Response;
use Illuminate\Support\Facades\Cache;
use Illuminate\Support\Facades\Http;
use Illuminate\Support\Facades\Log;
use Throwable;

class ResolveSmartMovieImportAction
{
    public function __construct(
        private readonly OmdbClient $omdbClient,
    ) {}

    /**
     * Fetch OMDb movie detail and KinoCheck trailer metadata in parallel (with plain-array caching),
     * merge them cleanly, and resolve local catalog duplicate status.
     *
     * @return array{
     *     source: string,
     *     imdb_id: string,
     *     tmdb_id: int|null,
     *     kinocheck_id: string|null,
     *     title: string,
     *     release_year: int|null,
     *     release_date: string|null,
     *     duration_minutes: int|null,
     *     synopsis: string|null,
     *     genres: array<int, string>,
     *     cast_names: array<int, string>,
     *     omdb_poster_url: string|null,
     *     trailer_youtube_id: string|null,
     *     trailer_url: string|null,
     *     trailer_thumbnail_url: string|null,
     *     kinocheck_found: bool,
     *     kinocheck_notice: string|null,
     *     already_imported: bool,
     *     existing_movie_id: int|null,
     * }
     */
    public function handle(string $imdbId, string $language = 'en'): array
    {
        $normalizedImdbId = $this->omdbClient->normalizeImdbId($imdbId);
        $normalizedLanguage = $this->normalizeLanguage($language);

        $omdbCacheKey = $this->omdbClient->detailCacheKey($normalizedImdbId);
        $kinoCacheKey = $this->kinocheckCacheKey($normalizedImdbId, $normalizedLanguage);

        $cachedOmdb = Cache::get($omdbCacheKey);
        $cachedKino = Cache::get($kinoCacheKey);

        $omdbDto = is_array($cachedOmdb) ? OmdbMovieDetailDTO::fromArray($cachedOmdb) : null;
        $kinoDto = is_array($cachedKino) ? MovieMetadataDTO::fromArray($cachedKino) : null;
        $kinoFound = $kinoDto !== null && $this->hasUsableKinoCheckData($kinoDto);
        $kinoNotice = null;

        if ($omdbDto === null) {
            $this->omdbClient->ensureNotRateLimited();
            $this->omdbClient->requireApiKey();
        }

        $shouldFetchKino = $kinoDto === null;

        if ($shouldFetchKino && Cache::get(KinoCheckClient::RATE_LIMIT_CACHE_KEY) === true) {
            $shouldFetchKino = false;
            $kinoFound = false;
            $kinoNotice = 'Kuota harian API KinoCheck sedang dalam masa tunggu (HTTP 429). Data film tetap dimuat dari OMDb.';
        }

        if ($omdbDto === null || $shouldFetchKino) {
            $omdbParams = $omdbDto === null ? $this->omdbClient->detailQueryParams($normalizedImdbId) : null;

            /** @var array<string, Response|Throwable> $responses */
            $responses = Http::pool(function (Pool $pool) use (
                $omdbParams,
                $shouldFetchKino,
                $normalizedImdbId,
                $normalizedLanguage,
            ): array {
                $requests = [];

                if ($omdbParams !== null) {
                    $requests[] = $this->omdbClient
                        ->configurePendingRequest($pool->as('omdb'))
                        ->get('/', $omdbParams);
                }

                if ($shouldFetchKino) {
                    $requests[] = $this->configureKinoCheckPoolRequest($pool->as('kinocheck'))
                        ->get('/movies', [
                            'imdb_id' => $normalizedImdbId,
                            'language' => $normalizedLanguage,
                            'categories' => 'Trailer',
                        ]);
                }

                return $requests;
            });

            if ($omdbDto === null) {
                $omdbDto = $this->resolveOmdbResponse(
                    $responses['omdb'] ?? null,
                    $omdbCacheKey,
                );
            }

            if ($shouldFetchKino) {
                [$kinoDto, $kinoFound, $kinoNotice] = $this->resolveKinoCheckResponse(
                    $responses['kinocheck'] ?? null,
                    $kinoCacheKey,
                );
            }
        }

        $kinocheckId = $kinoFound && $kinoDto !== null && $kinoDto->kinocheckId !== ''
            ? $kinoDto->kinocheckId
            : null;
        $resolvedImdbId = $omdbDto->imdbId !== '' ? $omdbDto->imdbId : $normalizedImdbId;

        $existingMovie = Movie::query()
            ->where(function (Builder $query) use ($resolvedImdbId, $kinocheckId): void {
                $query->where('imdb_id', $resolvedImdbId);

                if ($kinocheckId !== null) {
                    $query->orWhere('kinocheck_id', $kinocheckId);
                }
            })
            ->first(['id']);

        return [
            'source' => $kinoFound ? MovieSource::KinoCheck->value : MovieSource::Manual->value,
            'imdb_id' => $resolvedImdbId,
            'tmdb_id' => $kinoFound ? $kinoDto?->tmdbId : null,
            'kinocheck_id' => $kinocheckId,
            'title' => $omdbDto->title !== ''
                ? $omdbDto->title
                : ($kinoDto !== null ? $kinoDto->title : 'Untitled Movie'),
            'release_year' => $omdbDto->releaseYear ?? $kinoDto?->releaseYear,
            'release_date' => $omdbDto->releaseDate ?? $kinoDto?->releaseDate,
            'duration_minutes' => $omdbDto->durationMinutes,
            'synopsis' => $omdbDto->synopsis,
            'genres' => $this->mergeGenres($omdbDto->genres, $kinoDto !== null ? $kinoDto->genres : []),
            'cast_names' => $omdbDto->actors,
            'omdb_poster_url' => $omdbDto->posterUrl,
            'trailer_youtube_id' => $kinoFound ? $kinoDto?->trailerYoutubeId : null,
            'trailer_url' => $kinoFound ? $kinoDto?->trailerUrl : null,
            'trailer_thumbnail_url' => $kinoFound ? $kinoDto?->trailerThumbnailUrl : null,
            'kinocheck_found' => $kinoFound,
            'kinocheck_notice' => $kinoFound ? null : ($kinoNotice ?? 'Trailer belum tersedia di KinoCheck untuk film ini.'),
            'already_imported' => $existingMovie !== null,
            'existing_movie_id' => $existingMovie?->id,
        ];
    }

    private function resolveOmdbResponse(Response|Throwable|null $response, string $cacheKey): OmdbMovieDetailDTO
    {
        if ($response instanceof ConnectionException) {
            Log::warning('OMDb API connection failure or timeout during smart import.', [
                'error' => $this->omdbClient->redactSecrets($response->getMessage()),
            ]);

            throw OmdbException::timeout($response);
        }

        if ($response instanceof RequestException) {
            return $this->parseAndCacheOmdbResponse($response->response, $cacheKey);
        }

        if ($response instanceof Throwable || ! $response instanceof Response) {
            if ($response instanceof Throwable) {
                Log::warning('OMDb API unexpected pool exception during smart import.', [
                    'error' => $this->omdbClient->redactSecrets($response->getMessage()),
                ]);
            }

            throw OmdbException::upstreamFailure();
        }

        return $this->parseAndCacheOmdbResponse($response, $cacheKey);
    }

    private function parseAndCacheOmdbResponse(Response $response, string $cacheKey): OmdbMovieDetailDTO
    {
        $data = $this->omdbClient->parseResponse($response, 'detail');
        $dto = OmdbMovieDetailDTO::fromResponse($data);

        Cache::put($cacheKey, $dto->toArray(), $this->omdbClient->detailCacheTtl());

        return $dto;
    }

    /**
     * @return array{0: MovieMetadataDTO|null, 1: bool, 2: string|null}
     */
    private function resolveKinoCheckResponse(Response|Throwable|null $response, string $cacheKey): array
    {
        if ($response instanceof ConnectionException) {
            Log::warning('KinoCheck API connection failure or timeout during smart import.', [
                'error' => $response->getMessage(),
            ]);

            return [null, false, 'Koneksi ke KinoCheck API timeout. Data film tetap dimuat dari OMDb dan trailer dapat diisi manual.'];
        }

        if ($response instanceof RequestException) {
            $response = $response->response;
        } elseif ($response instanceof Throwable || ! $response instanceof Response) {
            if ($response instanceof Throwable) {
                Log::warning('KinoCheck API unexpected exception during smart import.', [
                    'error' => $response->getMessage(),
                ]);
            }

            return [null, false, 'KinoCheck API tidak dapat dihubungi saat ini. Data film tetap dimuat dari OMDb.'];
        }

        if ($response->status() === 429) {
            Cache::put(
                KinoCheckClient::RATE_LIMIT_CACHE_KEY,
                true,
                now()->addMinutes(KinoCheckClient::RATE_LIMIT_COOLDOWN_MINUTES),
            );

            Log::warning('KinoCheck API rate limit reached (HTTP 429) during smart import.', [
                'cooldown_minutes' => KinoCheckClient::RATE_LIMIT_COOLDOWN_MINUTES,
            ]);

            return [null, false, 'Kuota harian API KinoCheck tercapai (HTTP 429). Data film tetap dimuat dari OMDb dan trailer dapat diisi manual.'];
        }

        if ($response->status() === 404) {
            return [null, false, 'Trailer belum ditemukan di KinoCheck untuk IMDb ID ini. Data film tetap dimuat dari OMDb.'];
        }

        $data = $response->json();

        // KinoCheck quirk: /movies may return HTTP 200 with {"error": "Error", "message": "movie not found"}.
        if (! $response->successful() || ! is_array($data) || isset($data['error'])) {
            $errorMessage = is_array($data) && is_string($data['message'] ?? null)
                ? trim($data['message'])
                : null;

            Log::warning('KinoCheck API returned fallback response during smart import.', [
                'status' => $response->status(),
                'message' => $errorMessage,
            ]);

            if ($errorMessage !== null && str_contains(strtolower($errorMessage), 'not found')) {
                return [null, false, 'Trailer belum ditemukan di KinoCheck untuk IMDb ID ini. Data film tetap dimuat dari OMDb.'];
            }

            return [null, false, 'KinoCheck API tidak dapat memproses permintaan trailer saat ini. Data film tetap dimuat dari OMDb.'];
        }

        /** @var array<string, mixed> $data */
        $dto = MovieMetadataDTO::fromMovieResponse($data);
        $ttl = max(0, (int) config('services.kinocheck.cache_ttl_movie', 43200));

        Cache::put($cacheKey, $dto->toArray(includeExternalIds: true), $ttl);

        $found = $this->hasUsableKinoCheckData($dto);

        return [
            $dto,
            $found,
            $found ? null : 'Trailer belum tersedia di KinoCheck untuk film ini. Data film tetap dimuat dari OMDb.',
        ];
    }

    private function configureKinoCheckPoolRequest(PendingRequest $request): PendingRequest
    {
        $baseUrl = rtrim((string) config('services.kinocheck.base_url', 'https://api.kinocheck.com'), '/');
        $timeoutSeconds = max(1, (int) config('services.kinocheck.timeout_seconds', 8));
        $apiKey = config('services.kinocheck.api_key');

        $configured = $request
            ->baseUrl($baseUrl)
            ->acceptJson()
            ->connectTimeout(3)
            ->timeout($timeoutSeconds)
            ->retry([200], 0, function (Throwable $exception): bool {
                return $exception instanceof ConnectionException
                    || ($exception instanceof RequestException && $exception->response->serverError());
            }, throw: false);

        if (is_string($apiKey) && trim($apiKey) !== '') {
            $configured = $configured->withHeaders([
                'X-Api-Key' => trim($apiKey),
            ]);
        }

        return $configured;
    }

    private function hasUsableKinoCheckData(MovieMetadataDTO $dto): bool
    {
        return $dto->kinocheckId !== ''
            || $dto->trailerYoutubeId !== null
            || $dto->trailerUrl !== null;
    }

    /**
     * @param  array<int, string>  $primary
     * @param  array<int, string>  $secondary
     * @return array<int, string>
     */
    private function mergeGenres(array $primary, array $secondary): array
    {
        $merged = [];
        $seen = [];

        foreach ([...$primary, ...$secondary] as $genre) {
            $trimmed = trim($genre);

            if ($trimmed === '') {
                continue;
            }

            $key = mb_strtolower($trimmed);

            if (isset($seen[$key])) {
                continue;
            }

            $seen[$key] = true;
            $merged[] = $trimmed;
        }

        return $merged;
    }

    private function kinocheckCacheKey(string $imdbId, string $language): string
    {
        return "kinocheck:v2:movie:imdb_id:{$imdbId}:{$language}";
    }

    private function normalizeLanguage(string $language): string
    {
        $trimmed = strtolower(trim($language));

        return $trimmed !== '' ? $trimmed : 'en';
    }
}
