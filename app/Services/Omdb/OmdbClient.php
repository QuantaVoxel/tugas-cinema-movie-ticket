<?php

namespace App\Services\Omdb;

use Illuminate\Http\Client\ConnectionException;
use Illuminate\Http\Client\PendingRequest;
use Illuminate\Http\Client\RequestException;
use Illuminate\Http\Client\Response;
use Illuminate\Support\Facades\Cache;
use Illuminate\Support\Facades\Http;
use Illuminate\Support\Facades\Log;
use Throwable;

class OmdbClient
{
    public const string RATE_LIMIT_CACHE_KEY = 'omdb:rate_limited';

    public const int RATE_LIMIT_COOLDOWN_MINUTES = 15;

    /**
     * @return array{items: array<int, OmdbSearchItemDTO>, total_results: int}
     */
    public function searchMovies(string $query, ?int $year = null, int $page = 1): array
    {
        $trimmedQuery = trim($query);

        if ($trimmedQuery === '') {
            throw OmdbException::notFound('Kata kunci pencarian kosong');
        }

        $page = max(1, min(100, $page));
        $queryHash = sha1(mb_strtolower($trimmedQuery));
        $yearKey = $year !== null ? (string) $year : 'all';
        $cacheKey = "omdb:v1:search:{$queryHash}:{$yearKey}:p{$page}";

        try {
            // Store plain array in cache so Laravel 13's serializable_classes=false never yields __PHP_Incomplete_Class.
            /** @var array<string, mixed> $cached */
            $cached = Cache::remember($cacheKey, $this->searchCacheTtl(), function () use ($trimmedQuery, $year, $page): array {
                $params = [
                    's' => $trimmedQuery,
                    'type' => 'movie',
                    'page' => $page,
                ];

                if ($year !== null) {
                    $params['y'] = $year;
                }

                $data = $this->get($params, 'search');

                $rawItems = is_array($data['Search'] ?? null) ? $data['Search'] : [];
                $items = [];

                foreach ($rawItems as $rawItem) {
                    if (! is_array($rawItem)) {
                        continue;
                    }

                    /** @var array<string, mixed> $rawItem */
                    $dto = OmdbSearchItemDTO::fromSearchItem($rawItem);

                    if ($dto->imdbId !== '') {
                        $items[] = $dto->toArray();
                    }
                }

                $totalResults = isset($data['totalResults']) && is_numeric($data['totalResults'])
                    ? max(0, (int) $data['totalResults'])
                    : count($items);

                return [
                    'items' => $items,
                    'total_results' => $totalResults,
                ];
            });
        } catch (OmdbException $exception) {
            if ($exception->isNotFound()) {
                return [
                    'items' => [],
                    'total_results' => 0,
                ];
            }

            throw $exception;
        }

        $cachedItems = is_array($cached['items'] ?? null) ? $cached['items'] : [];
        $rehydratedItems = array_values(array_map(
            static fn (array $item): OmdbSearchItemDTO => OmdbSearchItemDTO::fromArray($item),
            array_filter($cachedItems, is_array(...)),
        ));

        $totalResults = isset($cached['total_results']) && is_numeric($cached['total_results'])
            ? max(0, (int) $cached['total_results'])
            : count($rehydratedItems);

        return [
            'items' => $rehydratedItems,
            'total_results' => $totalResults,
        ];
    }

    public function findByImdbId(string $imdbId): OmdbMovieDetailDTO
    {
        $normalizedId = $this->normalizeImdbId($imdbId);
        $cacheKey = $this->detailCacheKey($normalizedId);

        // Store plain array in cache so Laravel 13's serializable_classes=false never yields __PHP_Incomplete_Class.
        /** @var array<string, mixed> $cached */
        $cached = Cache::remember($cacheKey, $this->detailCacheTtl(), function () use ($normalizedId): array {
            $data = $this->get([
                'i' => $normalizedId,
                'plot' => 'full',
            ], 'detail');

            return OmdbMovieDetailDTO::fromResponse($data)->toArray();
        });

        return OmdbMovieDetailDTO::fromArray($cached);
    }

    public function normalizeImdbId(string $imdbId): string
    {
        $normalized = strtolower(trim($imdbId));

        if ($normalized === '' || preg_match('/^tt\d+$/', $normalized) !== 1) {
            throw OmdbException::notFound('Format IMDb ID tidak valid');
        }

        return $normalized;
    }

    public function detailCacheKey(string $imdbId): string
    {
        $normalized = strtolower(trim($imdbId));

        return "omdb:v1:detail:{$normalized}";
    }

    public function detailCacheTtl(): int
    {
        return max(0, (int) config('services.omdb.cache_ttl_detail', 43200));
    }

    public function searchCacheTtl(): int
    {
        return max(0, (int) config('services.omdb.cache_ttl_search', 1800));
    }

    public function requireApiKey(): string
    {
        $apiKey = config('services.omdb.api_key');

        if (! is_string($apiKey) || trim($apiKey) === '') {
            throw OmdbException::missingApiKey();
        }

        return trim($apiKey);
    }

    public function ensureNotRateLimited(): void
    {
        if (Cache::get(self::RATE_LIMIT_CACHE_KEY) === true) {
            throw OmdbException::rateLimited();
        }
    }

    /**
     * @return array<string, scalar>
     */
    public function detailQueryParams(string $imdbId): array
    {
        return [
            'apikey' => $this->requireApiKey(),
            'i' => $this->normalizeImdbId($imdbId),
            'plot' => 'full',
        ];
    }

    public function configurePendingRequest(PendingRequest $request): PendingRequest
    {
        $baseUrl = rtrim((string) config('services.omdb.base_url', 'https://www.omdbapi.com'), '/');
        $timeoutSeconds = max(1, (int) config('services.omdb.timeout_seconds', 8));

        return $request
            ->baseUrl($baseUrl)
            ->acceptJson()
            ->connectTimeout(3)
            ->timeout($timeoutSeconds)
            ->retry([200], 0, function (Throwable $exception): bool {
                return $exception instanceof ConnectionException
                    || ($exception instanceof RequestException && $exception->response->serverError());
            }, throw: false);
    }

    /**
     * @return array<string, mixed>
     */
    public function parseResponse(Response $response, string $operation): array
    {
        if ($response->status() === 429) {
            $this->activateRateLimitCooldown($operation);

            throw OmdbException::rateLimited();
        }

        if ($response->status() === 401) {
            Log::warning('OMDb API rejected API key (HTTP 401).', [
                'operation' => $operation,
            ]);

            throw OmdbException::invalidApiKey();
        }

        $data = $response->json();

        if (! $response->successful() || ! is_array($data)) {
            $errorDetail = is_array($data) && is_string($data['Error'] ?? null)
                ? $this->redactSecrets($data['Error'])
                : null;

            Log::warning('OMDb API returned an HTTP error response.', [
                'operation' => $operation,
                'status' => $response->status(),
                'error' => $errorDetail,
            ]);

            throw OmdbException::upstreamFailure($response->status(), $errorDetail);
        }

        $responseFlag = $data['Response'] ?? 'True';
        $isSuccess = $responseFlag === 'True' || $responseFlag === true;

        if (! $isSuccess) {
            $rawError = is_string($data['Error'] ?? null) ? trim($data['Error']) : 'Unknown error';
            $lowerError = strtolower($rawError);

            if (str_contains($lowerError, 'request limit reached') || str_contains($lowerError, 'limit reached')) {
                $this->activateRateLimitCooldown($operation);

                throw OmdbException::rateLimited();
            }

            if (str_contains($lowerError, 'invalid api key')) {
                Log::warning('OMDb API reported invalid API key.', [
                    'operation' => $operation,
                ]);

                throw OmdbException::invalidApiKey();
            }

            if (str_contains($lowerError, 'too many results')) {
                throw OmdbException::tooManyResults();
            }

            if (str_contains($lowerError, 'not found') || str_contains($lowerError, 'incorrect imdb id')) {
                throw OmdbException::notFound($rawError);
            }

            Log::warning('OMDb API returned Response=False error.', [
                'operation' => $operation,
                'error' => $this->redactSecrets($rawError),
            ]);

            throw OmdbException::upstreamFailure($response->status(), $this->redactSecrets($rawError));
        }

        /** @var array<string, mixed> $data */
        return $data;
    }

    public function redactSecrets(string $text): string
    {
        $sanitized = preg_replace('/([?&]apikey=)[^&\s]+/i', '$1[REDACTED]', $text);

        return is_string($sanitized) ? $sanitized : $text;
    }

    /**
     * @param  array<string, scalar>  $params
     * @return array<string, mixed>
     */
    private function get(array $params, string $operation): array
    {
        $this->ensureNotRateLimited();
        $apiKey = $this->requireApiKey();

        try {
            $response = $this->configurePendingRequest(Http::acceptJson())
                ->get('/', [
                    'apikey' => $apiKey,
                    ...$params,
                ]);
        } catch (ConnectionException $exception) {
            Log::warning('OMDb API connection failure or timeout.', [
                'operation' => $operation,
                'error' => $this->redactSecrets($exception->getMessage()),
            ]);

            throw OmdbException::timeout($exception);
        }

        return $this->parseResponse($response, $operation);
    }

    private function activateRateLimitCooldown(string $operation): void
    {
        Cache::put(
            self::RATE_LIMIT_CACHE_KEY,
            true,
            now()->addMinutes(self::RATE_LIMIT_COOLDOWN_MINUTES),
        );

        Log::warning('OMDb API rate limit reached.', [
            'operation' => $operation,
            'cooldown_minutes' => self::RATE_LIMIT_COOLDOWN_MINUTES,
        ]);
    }
}
