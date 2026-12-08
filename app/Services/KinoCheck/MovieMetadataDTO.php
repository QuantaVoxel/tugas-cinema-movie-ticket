<?php

namespace App\Services\KinoCheck;

use Illuminate\Support\Carbon;
use Throwable;

final readonly class MovieMetadataDTO
{
    /**
     * @param  array<int, string>  $genres
     */
    public function __construct(
        public string $kinocheckId,
        public string $title,
        public ?int $releaseYear,
        public ?string $releaseDate,
        public array $genres,
        public ?string $trailerYoutubeId,
        public ?string $trailerUrl,
        public ?string $trailerThumbnailUrl,
        public ?string $imdbId = null,
        public ?int $tmdbId = null,
    ) {}

    /**
     * @param  array<string, mixed>  $payload
     */
    public static function fromMovieResponse(array $payload): self
    {
        $trailer = self::extractPrimaryTrailer($payload);

        $kinocheckId = self::stringOrNull($payload['id'] ?? null) ?? '';
        $title = self::stringOrNull($payload['title'] ?? null)
            ?? self::stringOrNull($trailer['title'] ?? null)
            ?? 'Untitled Movie';

        $releaseDate = self::normalizeDate($payload['release_date'] ?? null);
        $releaseYear = self::intOrNull($payload['release_year'] ?? null)
            ?? ($releaseDate !== null ? (int) substr($releaseDate, 0, 4) : null);

        $genres = self::normalizeGenres(
            $trailer['genres'] ?? $payload['genres'] ?? [],
            self::stringOrNull($trailer['main_genre'] ?? $payload['main_genre'] ?? null),
        );

        $youtubeId = self::stringOrNull($trailer['youtube_video_id'] ?? $payload['youtube_video_id'] ?? null);
        $trailerUrl = self::stringOrNull($trailer['url'] ?? $payload['url'] ?? null)
            ?? ($youtubeId !== null ? "https://www.youtube.com/watch?v={$youtubeId}" : null);
        $thumbnailUrl = self::stringOrNull($trailer['thumbnail'] ?? null)
            ?? self::stringOrNull($payload['thumbnail'] ?? null)
            ?? self::stringOrNull($trailer['youtube_thumbnail'] ?? null)
            ?? self::stringOrNull($payload['youtube_thumbnail'] ?? null);

        return new self(
            kinocheckId: $kinocheckId,
            title: $title,
            releaseYear: $releaseYear,
            releaseDate: $releaseDate,
            genres: $genres,
            trailerYoutubeId: $youtubeId,
            trailerUrl: $trailerUrl,
            trailerThumbnailUrl: $thumbnailUrl,
            imdbId: self::normalizeImdbId($payload['imdb_id'] ?? null),
            tmdbId: self::intOrNull($payload['tmdb_id'] ?? null),
        );
    }

    /**
     * @param  array<string, mixed>  $item
     */
    public static function fromTrailerItem(array $item): self
    {
        /** @var array<string, mixed> $resource */
        $resource = is_array($item['resource'] ?? null) ? $item['resource'] : [];

        $kinocheckId = self::stringOrNull($resource['id'] ?? $item['id'] ?? null) ?? '';
        $title = self::stringOrNull($resource['title'] ?? null)
            ?? self::stringOrNull($item['title'] ?? null)
            ?? 'Untitled Movie';

        $releaseDate = self::normalizeDate($resource['release_date'] ?? $item['release_date'] ?? null);
        $releaseYear = self::intOrNull($resource['release_year'] ?? $item['release_year'] ?? null)
            ?? ($releaseDate !== null ? (int) substr($releaseDate, 0, 4) : null);

        $genres = self::normalizeGenres(
            $item['genres'] ?? [],
            self::stringOrNull($item['main_genre'] ?? null),
        );

        $youtubeId = self::stringOrNull($item['youtube_video_id'] ?? null);
        $trailerUrl = self::stringOrNull($item['url'] ?? null)
            ?? ($youtubeId !== null ? "https://www.youtube.com/watch?v={$youtubeId}" : null);
        $thumbnailUrl = self::stringOrNull($item['thumbnail'] ?? null)
            ?? self::stringOrNull($resource['thumbnail'] ?? null)
            ?? self::stringOrNull($item['youtube_thumbnail'] ?? null)
            ?? self::stringOrNull($resource['youtube_thumbnail'] ?? null);

        return new self(
            kinocheckId: $kinocheckId,
            title: $title,
            releaseYear: $releaseYear,
            releaseDate: $releaseDate,
            genres: $genres,
            trailerYoutubeId: $youtubeId,
            trailerUrl: $trailerUrl,
            trailerThumbnailUrl: $thumbnailUrl,
            imdbId: self::normalizeImdbId($resource['imdb_id'] ?? $item['imdb_id'] ?? null),
            tmdbId: self::intOrNull($resource['tmdb_id'] ?? $item['tmdb_id'] ?? null),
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
        $releaseYear = self::intOrNull($data['release_year'] ?? null)
            ?? ($releaseDate !== null ? (int) substr($releaseDate, 0, 4) : null);
        $youtubeId = self::stringOrNull($data['trailer_youtube_id'] ?? null);

        return new self(
            kinocheckId: self::stringOrNull($data['kinocheck_id'] ?? null) ?? '',
            title: self::stringOrNull($data['title'] ?? null) ?? 'Untitled Movie',
            releaseYear: $releaseYear,
            releaseDate: $releaseDate,
            genres: self::normalizeGenres($data['genres'] ?? [], null),
            trailerYoutubeId: $youtubeId,
            trailerUrl: self::stringOrNull($data['trailer_url'] ?? null)
                ?? ($youtubeId !== null ? "https://www.youtube.com/watch?v={$youtubeId}" : null),
            trailerThumbnailUrl: self::stringOrNull($data['trailer_thumbnail_url'] ?? null),
            imdbId: self::normalizeImdbId($data['imdb_id'] ?? null),
            tmdbId: self::intOrNull($data['tmdb_id'] ?? null),
        );
    }

    /**
     * @return array{
     *     kinocheck_id: string,
     *     title: string,
     *     release_year: int|null,
     *     release_date: string|null,
     *     genres: array<int, string>,
     *     trailer_youtube_id: string|null,
     *     trailer_url: string|null,
     *     trailer_thumbnail_url: string|null,
     *     imdb_id?: string|null,
     *     tmdb_id?: int|null,
     * }
     */
    public function toArray(bool $includeExternalIds = false): array
    {
        $payload = [
            'kinocheck_id' => $this->kinocheckId,
            'title' => $this->title,
            'release_year' => $this->releaseYear,
            'release_date' => $this->releaseDate,
            'genres' => $this->genres,
            'trailer_youtube_id' => $this->trailerYoutubeId,
            'trailer_url' => $this->trailerUrl,
            'trailer_thumbnail_url' => $this->trailerThumbnailUrl,
        ];

        if ($includeExternalIds) {
            $payload['imdb_id'] = $this->imdbId;
            $payload['tmdb_id'] = $this->tmdbId;
        }

        return $payload;
    }

    /**
     * @param  array<string, mixed>  $payload
     * @return array<string, mixed>
     */
    private static function extractPrimaryTrailer(array $payload): array
    {
        if (is_array($payload['trailer'] ?? null)) {
            return $payload['trailer'];
        }

        $videos = $payload['videos'] ?? null;

        if (is_array($videos) && isset($videos[0]) && is_array($videos[0])) {
            return $videos[0];
        }

        return [];
    }

    /**
     * @return array<int, string>
     */
    private static function normalizeGenres(mixed $genres, ?string $fallbackGenre): array
    {
        $normalized = [];

        if (is_array($genres)) {
            foreach ($genres as $genre) {
                if (is_string($genre)) {
                    $trimmed = trim($genre);

                    if ($trimmed !== '') {
                        $normalized[] = $trimmed;
                    }
                }
            }
        }

        if ($normalized === [] && $fallbackGenre !== null) {
            $normalized[] = $fallbackGenre;
        }

        return array_values(array_unique($normalized));
    }

    private static function normalizeImdbId(mixed $value): ?string
    {
        $raw = self::stringOrNull($value);

        if ($raw === null || preg_match('/^tt\d+$/i', $raw) !== 1) {
            return null;
        }

        return strtolower($raw);
    }

    private static function stringOrNull(mixed $value): ?string
    {
        if (! is_string($value) && ! is_int($value) && ! is_float($value)) {
            return null;
        }

        $trimmed = trim((string) $value);

        return $trimmed !== '' ? $trimmed : null;
    }

    private static function intOrNull(mixed $value): ?int
    {
        if (is_int($value)) {
            return $value > 0 ? $value : null;
        }

        if (is_string($value) && is_numeric(trim($value))) {
            $parsed = (int) trim($value);

            return $parsed > 0 ? $parsed : null;
        }

        return null;
    }

    private static function normalizeDate(mixed $value): ?string
    {
        if (! is_string($value)) {
            return null;
        }

        $trimmed = trim($value);

        if ($trimmed === '') {
            return null;
        }

        try {
            return Carbon::parse($trimmed)->format('Y-m-d');
        } catch (Throwable) {
            return null;
        }
    }
}
