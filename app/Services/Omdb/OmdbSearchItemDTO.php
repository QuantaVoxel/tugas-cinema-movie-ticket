<?php

namespace App\Services\Omdb;

final readonly class OmdbSearchItemDTO
{
    public function __construct(
        public string $imdbId,
        public string $title,
        public ?int $year,
        public ?string $posterUrl,
    ) {}

    /**
     * @param  array<string, mixed>  $item
     */
    public static function fromSearchItem(array $item): self
    {
        return new self(
            imdbId: self::normalizeImdbId($item['imdbID'] ?? null),
            title: self::normalizeText($item['Title'] ?? null) ?? 'Untitled Movie',
            year: self::normalizeYear($item['Year'] ?? null),
            posterUrl: self::normalizePosterUrl($item['Poster'] ?? null),
        );
    }

    /**
     * Rehydrate a DTO instance from a cached plain array without PHP object deserialization.
     *
     * @param  array<string, mixed>  $data
     */
    public static function fromArray(array $data): self
    {
        return new self(
            imdbId: self::normalizeImdbId($data['imdb_id'] ?? null),
            title: self::normalizeText($data['title'] ?? null) ?? 'Untitled Movie',
            year: self::normalizeYear($data['year'] ?? null),
            posterUrl: self::normalizePosterUrl($data['poster_url'] ?? null),
        );
    }

    /**
     * @return array{
     *     imdb_id: string,
     *     title: string,
     *     year: int|null,
     *     poster_url: string|null,
     * }
     */
    public function toArray(): array
    {
        return [
            'imdb_id' => $this->imdbId,
            'title' => $this->title,
            'year' => $this->year,
            'poster_url' => $this->posterUrl,
        ];
    }

    private static function normalizeImdbId(mixed $value): string
    {
        $text = self::normalizeText($value);

        return $text !== null ? strtolower($text) : '';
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
