<?php

namespace App\Services\KinoCheck;

use Illuminate\Http\Client\ConnectionException;
use Illuminate\Http\Client\PendingRequest;
use Illuminate\Http\Client\RequestException;
use Illuminate\Support\Facades\Cache;
use Illuminate\Support\Facades\Http;
use Illuminate\Support\Facades\Log;
use Illuminate\Support\Str;
use Throwable;

class KinoCheckClient
{
    public const string RATE_LIMIT_CACHE_KEY = 'kinocheck:rate_limited';

    public const int RATE_LIMIT_COOLDOWN_MINUTES = 15;

    /**
     * @return array<int, MovieMetadataDTO>
     */
    public function trending(string $language = 'en', int $page = 1, int $limit = 20): array
    {
        $language = $this->normalizeLanguage($language);
        $page = max(1, $page);
        $limit = max(1, min(30, $limit));
        $cacheKey = "kinocheck:v2:trending:{$language}:p{$page}:l{$limit}";

        return $this->rememberTrailerList($cacheKey, function () use ($language, $page, $limit): array {
            $data = $this->get('/trailers/trending', [
                'language' => $language,
                'page' => $page,
                'limit' => $limit,
            ]);

            return $this->mapTrailerCollection($data, requireMovieType: false);
        });
    }

    /**
     * @return array<int, MovieMetadataDTO>
     */
    public function latest(string $language = 'en', int $page = 1, int $limit = 20): array
    {
        $language = $this->normalizeLanguage($language);
        $page = max(1, $page);
        $limit = max(1, min(30, $limit));
        $cacheKey = "kinocheck:v2:latest:{$language}:p{$page}:l{$limit}";

        return $this->rememberTrailerList($cacheKey, function () use ($language, $page, $limit): array {
            $data = $this->get('/trailers/latest', [
                'language' => $language,
                'page' => $page,
                'limit' => $limit,
            ]);

            return $this->mapTrailerCollection($data, requireMovieType: true);
        });
    }

    /**
     * @return array<int, MovieMetadataDTO>
     */
    public function byGenre(string $genre, string $language = 'en', int $page = 1, int $limit = 20): array
    {
        $genre = trim($genre);
        $language = $this->normalizeLanguage($language);
        $page = max(1, $page);
        $limit = max(1, min(30, $limit));
        $genreSlug = Str::slug($genre) ?: 'all';
        $cacheKey = "kinocheck:v2:trailers:{$language}:g{$genreSlug}:p{$page}:l{$limit}";

        return $this->rememberTrailerList($cacheKey, function () use ($genre, $language, $page, $limit): array {
            $data = $this->get('/trailers', [
                'language' => $language,
                'genres' => $genre,
                'page' => $page,
                'limit' => $limit,
            ]);

            return $this->mapTrailerCollection($data, requireMovieType: false);
        });
    }

    public function findMovie(string $query, string $language = 'en', ?string $parameter = null): MovieMetadataDTO
    {
        $trimmed = trim($query);

        if ($trimmed === '') {
            throw KinoCheckException::notFound('ID KinoCheck kosong');
        }

        [$param, $normalizedValue] = $this->resolveMovieLookupParameter($trimmed, $parameter);
        $language = $this->normalizeLanguage($language);
        $cacheKey = "kinocheck:v2:movie:{$param}:{$normalizedValue}:{$language}";

        // Store plain array in cache so Laravel 13's serializable_classes=false never yields __PHP_Incomplete_Class.
        /** @var array<string, mixed> $cached */
        $cached = Cache::remember($cacheKey, $this->movieCacheTtl(), function () use ($param, $normalizedValue, $language): array {
            $data = $this->get('/movies', [
                $param => $normalizedValue,
                'language' => $language,
                'categories' => 'Trailer',
            ]);

            return MovieMetadataDTO::fromMovieResponse($data)->toArray();
        });

        return MovieMetadataDTO::fromArray($cached);
    }

    public function findById(string $id, string $language = 'en'): MovieMetadataDTO
    {
        return $this->findMovie($id, $language, 'id');
    }

    /**
     * @return array{0: 'id'|'tmdb_id'|'imdb_id', 1: string}
     */
    private function resolveMovieLookupParameter(string $trimmed, ?string $explicitParameter = null): array
    {
        if (in_array($explicitParameter, ['id', 'tmdb_id', 'imdb_id'], true)) {
            $normalizedValue = match ($explicitParameter) {
                'imdb_id' => strtolower($trimmed),
                'tmdb_id' => ctype_digit($trimmed) && (int) $trimmed > 0 ? (string) (int) $trimmed : $trimmed,
                'id' => $trimmed,
            };

            return [$explicitParameter, $normalizedValue];
        }

        if (preg_match('/^tt\d+$/i', $trimmed) === 1) {
            return ['imdb_id', strtolower($trimmed)];
        }

        if (ctype_digit($trimmed) && (int) $trimmed > 0) {
            return ['tmdb_id', (string) (int) $trimmed];
        }

        return ['id', $trimmed];
    }

    /**
     * @param  callable(): array<int, MovieMetadataDTO>  $resolver
     * @return array<int, MovieMetadataDTO>
     */
    private function rememberTrailerList(string $cacheKey, callable $resolver): array
    {
        // Store plain arrays instead of DTO objects to avoid __PHP_Incomplete_Class on serialized stores.
        /** @var array<int, array<string, mixed>> $cached */
        $cached = Cache::remember($cacheKey, $this->listCacheTtl(), static function () use ($resolver): array {
            return array_map(
                static fn (MovieMetadataDTO $dto): array => $dto->toArray(),
                $resolver(),
            );
        });

        return array_values(array_map(
            static fn (array $item): MovieMetadataDTO => MovieMetadataDTO::fromArray($item),
            array_filter($cached, is_array(...)),
        ));
    }

    /**
     * @param  array<string, scalar>  $query
     * @return array<string, mixed>
     */
    private function get(string $path, array $query): array
    {
        if (Cache::get(self::RATE_LIMIT_CACHE_KEY) === true) {
            throw KinoCheckException::rateLimited();
        }

        try {
            $response = $this->buildRequest()->get($path, $query);
        } catch (ConnectionException $exception) {
            Log::warning('KinoCheck API connection failure or timeout.', [
                'path' => $path,
                'error' => $exception->getMessage(),
            ]);

            throw KinoCheckException::timeout($exception);
        }

        if ($response->status() === 429) {
            Cache::put(
                self::RATE_LIMIT_CACHE_KEY,
                true,
                now()->addMinutes(self::RATE_LIMIT_COOLDOWN_MINUTES),
            );

            Log::warning('KinoCheck API rate limit reached (HTTP 429).', [
                'path' => $path,
                'cooldown_minutes' => self::RATE_LIMIT_COOLDOWN_MINUTES,
            ]);

            throw KinoCheckException::rateLimited();
        }

        if ($response->status() === 404) {
            throw KinoCheckException::notFound();
        }

        $data = $response->json();

        // KinoCheck quirk: /movies may return HTTP 200 with {"error": "Error", "message": "movie not found"}.
        if (! $response->successful() || ! is_array($data) || isset($data['error'])) {
            $errorMessage = is_array($data) && is_string($data['message'] ?? null)
                ? $data['message']
                : null;

            Log::warning('KinoCheck API returned an error response.', [
                'path' => $path,
                'status' => $response->status(),
                'message' => $errorMessage,
            ]);

            if (is_array($data) && isset($data['error'])) {
                $isNotFound = $errorMessage !== null && str_contains(strtolower($errorMessage), 'not found');

                if ($isNotFound) {
                    throw KinoCheckException::notFound($errorMessage);
                }

                throw KinoCheckException::upstreamFailure($response->status(), $errorMessage);
            }

            throw KinoCheckException::upstreamFailure($response->status(), $errorMessage);
        }

        /** @var array<string, mixed> $data */
        return $data;
    }

    private function buildRequest(): PendingRequest
    {
        $baseUrl = rtrim((string) config('services.kinocheck.base_url', 'https://api.kinocheck.com'), '/');
        $timeoutSeconds = max(1, (int) config('services.kinocheck.timeout_seconds', 8));
        $apiKey = config('services.kinocheck.api_key');

        $request = Http::baseUrl($baseUrl)
            ->acceptJson()
            ->connectTimeout(3)
            ->timeout($timeoutSeconds)
            ->retry([200], 0, function (Throwable $exception): bool {
                return $exception instanceof ConnectionException
                    || ($exception instanceof RequestException && $exception->response->serverError());
            }, throw: false);

        if (is_string($apiKey) && trim($apiKey) !== '') {
            $request = $request->withHeaders([
                'X-Api-Key' => trim($apiKey),
            ]);
        }

        return $request;
    }

    /**
     * @param  array<string, mixed>  $data
     * @return array<int, MovieMetadataDTO>
     */
    private function mapTrailerCollection(array $data, bool $requireMovieType): array
    {
        $items = [];

        foreach ($data as $key => $item) {
            if ($key === '_metadata' || ! is_array($item)) {
                continue;
            }

            $resource = is_array($item['resource'] ?? null) ? $item['resource'] : null;
            $resourceType = is_array($resource) && is_string($resource['type'] ?? null)
                ? strtolower(trim($resource['type']))
                : null;

            if ($requireMovieType && $resourceType !== 'movie') {
                continue;
            }

            if (! $requireMovieType && $resourceType !== null && $resourceType !== 'movie') {
                continue;
            }

            /** @var array<string, mixed> $item */
            $dto = MovieMetadataDTO::fromTrailerItem($item);

            if ($dto->kinocheckId === '' && $dto->trailerYoutubeId === null) {
                continue;
            }

            $items[] = $dto;
        }

        return $items;
    }

    private function listCacheTtl(): int
    {
        return max(0, (int) config('services.kinocheck.cache_ttl_list', 1800));
    }

    private function movieCacheTtl(): int
    {
        return max(0, (int) config('services.kinocheck.cache_ttl_movie', 43200));
    }

    private function normalizeLanguage(string $language): string
    {
        $trimmed = strtolower(trim($language));

        return $trimmed !== '' ? $trimmed : 'en';
    }
}
