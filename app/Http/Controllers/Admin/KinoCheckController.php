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
        [$by, $value, $language] = $this->resolveLookupParameters($request);

        try {
            $dto = $client->findMovie($by, $value, $language);
        } catch (KinoCheckException $exception) {
            return response()->json([
                'message' => $exception->getMessage(),
                'fallback_manual' => true,
                'rate_limited' => $exception->isRateLimited(),
                'not_found' => $exception->isNotFound(),
            ], $exception->httpStatusCode());
        }

        $alreadyImported = Movie::query()
            ->where(function ($query) use ($dto): void {
                if ($dto->kinocheckId !== '') {
                    $query->orWhere('kinocheck_id', $dto->kinocheckId);
                }
                if ($dto->tmdbId !== null) {
                    $query->orWhere('tmdb_id', $dto->tmdbId);
                }
                if ($dto->imdbId !== null) {
                    $query->orWhere('imdb_id', $dto->imdbId);
                }
            })
            ->exists();

        $movie = $dto->toArray();
        $movie['already_imported'] = $alreadyImported;

        return response()->json([
            'movie' => $movie,
        ]);
    }

    /**
     * @return array{0: string, 1: string, 2: string}
     */
    private function resolveLookupParameters(Request $request): array
    {
        $language = is_string($request->query('language')) && trim((string) $request->query('language')) !== ''
            ? trim((string) $request->query('language'))
            : 'en';

        if ($request->filled('by') || $request->filled('query')) {
            $validated = $request->validate([
                'by' => ['required', 'string', Rule::in(['id', 'tmdb_id', 'imdb_id'])],
                'query' => ['required', 'string', 'max:64'],
            ], [
                'by.required' => 'Pilih jenis ID pencarian KinoCheck.',
                'query.required' => 'Masukkan ID film yang ingin dicari.',
            ]);

            $by = (string) $validated['by'];
            $value = trim((string) $validated['query']);

            if ($by === 'tmdb_id' && ! ctype_digit($value)) {
                $request->validate([
                    'query' => ['integer', 'min:1'],
                ], [
                    'query.integer' => 'TMDB ID harus berupa angka.',
                ]);
            }

            return [$by, $value, $language];
        }

        foreach (['tmdb_id', 'imdb_id', 'id'] as $candidateKey) {
            if ($request->filled($candidateKey)) {
                $validated = $request->validate([
                    $candidateKey => $candidateKey === 'tmdb_id'
                        ? ['required', 'integer', 'min:1']
                        : ['required', 'string', 'max:64'],
                ]);

                return [$candidateKey, trim((string) $validated[$candidateKey]), $language];
            }
        }

        $request->validate([
            'query' => ['required', 'string'],
        ], [
            'query.required' => 'Masukkan TMDB ID, IMDb ID, atau KinoCheck ID.',
        ]);

        return ['id', '', $language];
    }
}
