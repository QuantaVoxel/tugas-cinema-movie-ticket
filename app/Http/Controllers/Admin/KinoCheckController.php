<?php

namespace App\Http\Controllers\Admin;

use App\Http\Controllers\Controller;
use App\Models\Movie;
use App\Services\KinoCheck\KinoCheckClient;
use App\Services\KinoCheck\KinoCheckException;
use App\Services\KinoCheck\MovieMetadataDTO;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Validation\Rule;

class KinoCheckController extends Controller
{
    public function trailers(Request $request, KinoCheckClient $client): JsonResponse
    {
        $validated = $request->validate([
            'feed' => ['nullable', 'string', Rule::in(['trending', 'latest', 'genre'])],
            'genre' => ['nullable', 'string', 'max:60'],
            'language' => ['nullable', 'string', 'max:10'],
            'page' => ['nullable', 'integer', 'min:1', 'max:50'],
            'limit' => ['nullable', 'integer', 'min:1', 'max:30'],
        ]);

        $feed = is_string($validated['feed'] ?? null) ? $validated['feed'] : 'trending';
        $genre = is_string($validated['genre'] ?? null) ? trim($validated['genre']) : '';
        $language = is_string($validated['language'] ?? null) ? $validated['language'] : 'en';
        $page = isset($validated['page']) ? (int) $validated['page'] : 1;
        $limit = isset($validated['limit']) ? (int) $validated['limit'] : 12;

        try {
            $dtos = match (true) {
                $genre !== '' => $client->byGenre($genre, $language, $page, $limit),
                $feed === 'latest' => $client->latest($language, $page, $limit),
                default => $client->trending($language, $page, $limit),
            };
        } catch (KinoCheckException $exception) {
            return response()->json([
                'message' => $exception->getMessage(),
                'fallback_manual' => true,
                'rate_limited' => $exception->isRateLimited(),
                'not_found' => $exception->isNotFound(),
            ], $exception->httpStatusCode());
        }

        $kinocheckIds = array_values(array_filter(array_map(
            static fn (MovieMetadataDTO $dto): string => $dto->kinocheckId,
            $dtos,
        )));

        /** @var array<int, string> $importedIds */
        $importedIds = $kinocheckIds !== []
            ? Movie::query()->whereIn('kinocheck_id', $kinocheckIds)->pluck('kinocheck_id')->all()
            : [];

        $items = array_map(static function (MovieMetadataDTO $dto) use ($importedIds): array {
            $payload = $dto->toArray();
            $payload['already_imported'] = $dto->kinocheckId !== ''
                && in_array($dto->kinocheckId, $importedIds, true);

            return $payload;
        }, $dtos);

        return response()->json([
            'items' => $items,
            'feed' => $genre !== '' ? 'genre' : $feed,
        ]);
    }

    public function lookup(Request $request, KinoCheckClient $client): JsonResponse
    {
        [$lookupValue, $language, $explicitParameter] = $this->resolveLookupParameters($request);

        try {
            $dto = $client->findMovie($lookupValue, $language, $explicitParameter);
        } catch (KinoCheckException $exception) {
            return response()->json([
                'message' => $exception->getMessage(),
                'fallback_manual' => true,
                'rate_limited' => $exception->isRateLimited(),
                'not_found' => $exception->isNotFound(),
            ], $exception->httpStatusCode());
        }

        $alreadyImported = $dto->kinocheckId !== ''
            && Movie::query()->where('kinocheck_id', $dto->kinocheckId)->exists();

        $movie = $dto->toArray();
        $movie['already_imported'] = $alreadyImported;

        return response()->json([
            'movie' => $movie,
        ]);
    }

    /**
     * @return array{0: string, 1: string, 2: 'id'|'tmdb_id'|'imdb_id'|null}
     */
    private function resolveLookupParameters(Request $request): array
    {
        $language = is_string($request->query('language')) && trim((string) $request->query('language')) !== ''
            ? trim((string) $request->query('language'))
            : 'en';

        if ($request->filled('query')) {
            $validated = $request->validate([
                'query' => ['required', 'string', 'max:64'],
            ]);

            return [trim((string) $validated['query']), $language, null];
        }

        foreach (['id', 'tmdb_id', 'imdb_id'] as $parameter) {
            if ($request->filled($parameter)) {
                $validated = $request->validate([
                    $parameter => ['required', 'string', 'max:64'],
                ]);

                /** @var 'id'|'tmdb_id'|'imdb_id' $parameter */
                return [trim((string) $validated[$parameter]), $language, $parameter];
            }
        }

        $request->validate([
            'query' => ['required', 'string', 'max:64'],
        ], [
            'query.required' => 'Masukkan KinoCheck ID, TMDB ID, atau IMDb ID.',
        ]);

        return ['', $language, null];
    }
}
