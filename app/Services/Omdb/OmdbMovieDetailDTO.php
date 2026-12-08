<?php

namespace App\Services\Omdb;

use Illuminate\Support\Carbon;
use Throwable;

final readonly class OmdbMovieDetailDTO
{
    /**
     * @param  array<int, string>  $genres
     * @param  array<int, string>  $actors
     */
    public function __construct(
        public string $imdbId,
        public string $title,
        public ?int $releaseYear,
        public ?string $releaseDate,
        public ?int $durationMinutes,
        public ?string $synopsis,
        public array $genres,
        public array $actors,
        public ?string $posterUrl,
    ) {}

    /**
     * @param  array<string, mixed>  $payload
     */
    public static function fromResponse(array $payload): self
    {
        $releaseDate = self::normalizeDate($payload['Released'] ?? null);
        $releaseYear = self::normalizeYear($payload['Year'] ?? null)
            ?? ($releaseDate !== null ? (int) substr($releaseDate, 0, 4) : null);

        return new self(
            imdbId: self::normalizeImdbId($payload['imdbID'] ?? null),
            title: self::normalizeText($payload['Title'] ?? null) ?? 'Untitled Movie',
            releaseYear: $releaseYear,
            releaseDate: $releaseDate,
            durationMinutes: self::parseRuntimeMinutes($payload['Runtime'] ?? null),
            synopsis: self::normalizeText($payload['Plot'] ?? null),
            genres: self::parseCommaSeparatedList($payload['Genre'] ?? null),
            actors: self::parseCommaSeparatedList($payload['Actors'] ?? null),
            posterUrl: self::normalizePosterUrl($payload['Poster'] ?? null),
        );
    }

    /**
     * Rehydrate a DTO instance from a cached plain array without PHP object deserialization.
     *
     * @param  array<string, mixed>  $data
     */
    public static function fromArray(array $data): self
    {
        $releaseDate = self::normalizeDate($data['release_date'] ?? null);
        $releaseYear = self::normalizeYear($data['release_year'] ?? null)
            ?? ($releaseDate !== null ? (int) substr($releaseDate, 0, 4) : null);

        return new self(
            imdbId: self::normalizeImdbId($data['imdb_id'] ?? null),
            title: self::normalizeText($data['title'] ?? null) ?? 'Untitled Movie',
            releaseYear: $releaseYear,
            releaseDate: $releaseDate,
            durationMinutes: self::normalizeDuration($data['duration_minutes'] ?? null),
            synopsis: self::normalizeText($data['synopsis'] ?? null),
            genres: self::normalizeStringList($data['genres'] ?? []),
            actors: self::normalizeStringList($data['actors'] ?? []),
            posterUrl: self::normalizePosterUrl($data['poster_url'] ?? null),
        );
    }

    /**
     * @return array{
     *     imdb_id: string,
     *     title: string,
     *     release_year: int|null,
     *     release_date: string|null,
     *     duration_minutes: int|null,
     *     synopsis: string|null,
     *     genres: array<int, string>,
     *     actors: array<int, string>,
     *     poster_url: string|null,
     * }
     */
    public function toArray(): array
    {
        return [
            'imdb_id' => $this->imdbId,
            'title' => $this->title,
            'release_year' => $this->releaseYear,
            'release_date' => $this->releaseDate,
            'duration_minutes' => $this->durationMinutes,
            'synopsis' => $this->synopsis,
            'genres' => $this->genres,
            'actors' => $this->actors,
            'poster_url' => $this->posterUrl,
        ];
    }

    private static function normalizeImdbId(mixed $value): string
    {
        $text = self::normalizeText($value);

        return $text !== null ? strtolower($text) : '';
    }

    private static function parseRuntimeMinutes(mixed $value): ?int
    {
        if (is_int($value)) {
            return $value > 0 ? $value : null;
        }

        $text = self::normalizeText($value);

        if ($text === null || preg_match('/(\d+)/', $text, $matches) !== 1) {
            return null;
        }

        $minutes = (int) $matches[1];

        return $minutes > 0 ? $minutes : null;
    }

    private static function normalizeDuration(mixed $value): ?int
    {
        if (is_int($value)) {
            return $value > 0 ? $value : null;
        }

        if (is_string($value) && is_numeric(trim($value))) {
            $minutes = (int) trim($value);

            return $minutes > 0 ? $minutes : null;
        }

        return null;
    }

    private static function normalizeDate(mixed $value): ?string
    {
        $text = self::normalizeText($value);

        if ($text === null) {
            return null;
        }

        try {
            return Carbon::parse($text)->format('Y-m-d');
        } catch (Throwable) {
            return null;
        }
    }

    private static function normalizeYear(mixed $value): ?int
    {
        if (is_int($value)) {
            return $value >= 1800 && $value <= 2100 ? $value : null;
        }

        $text = self::normalizeText($value);

        if ($text === null || preg_match('/^(\d{4})/', $text, $matches) !== 1) {
            return null;
        }

        $year = (int) $matches[1];

        return $year >= 1800 && $year <= 2100 ? $year : null;
    }

    /**
     * @return array<int, string>
     */
    private static function parseCommaSeparatedList(mixed $value): array
    {
        if (is_array($value)) {
            return self::normalizeStringList($value);
        }

        $text = self::normalizeText($value);

        if ($text === null) {
            return [];
        }

        return self::normalizeStringList(explode(',', $text));
    }

    /**
     * @return array<int, string>
     */
    private static function normalizeStringList(mixed $values): array
    {
        if (! is_array($values)) {
            return [];
        }

        $items = [];

        foreach ($values as $value) {
            $normalized = self::normalizeText($value);

            if ($normalized !== null) {
                $items[] = $normalized;
            }
        }

        return array_values(array_unique($items));
    }

    private static function normalizePosterUrl(mixed $value): ?string
    {
        $url = self::normalizeText($value);

        if ($url === null || filter_var($url, FILTER_VALIDATE_URL) === false) {
            return null;
        }

        $scheme = strtolower((string) parse_url($url, PHP_URL_SCHEME));

        return in_array($scheme, ['http', 'https'], true) ? $url : null;
    }

    private static function normalizeText(mixed $value): ?string
    {
        if (! is_string($value) && ! is_int($value) && ! is_float($value)) {
            return null;
        }

        $trimmed = trim((string) $value);

        if ($trimmed === '' || strcasecmp($trimmed, 'N/A') === 0) {
            return null;
        }

        return $trimmed;
    }
}
