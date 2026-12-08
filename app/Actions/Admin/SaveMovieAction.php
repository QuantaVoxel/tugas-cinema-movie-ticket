<?php

namespace App\Actions\Admin;

use App\Models\Movie;
use App\Models\MovieCast;
use App\Models\User;
use App\Services\Storage\MediaStorageService;
use Illuminate\Http\UploadedFile;
use Illuminate\Support\Carbon;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Str;
use Throwable;

class SaveMovieAction
{
    public function __construct(
        private readonly MediaStorageService $mediaStorage,
    ) {}

    /**
     * @param  array<string, mixed>  $validated
     * @param  array<int, UploadedFile|null>  $castAvatarFiles
     */
    public function handle(
        array $validated,
        ?UploadedFile $posterFile = null,
        array $castAvatarFiles = [],
        ?Movie $movie = null,
        ?User $actor = null,
    ): Movie {
        /** @var array<int, string> $newlyStoredPaths */
        $newlyStoredPaths = [];
        /** @var array<int, string> $pathsToDeleteAfterCommit */
        $pathsToDeleteAfterCommit = [];

        $isCreating = $movie === null;
        $posterPath = $movie?->poster_path;
        $removePoster = ($validated['remove_poster'] ?? false) === true;
        $remotePosterUrl = $this->normalizeHttpUrl($validated['remote_poster_url'] ?? null);

        if ($posterFile instanceof UploadedFile) {
            $storedPoster = $this->mediaStorage->storePublic($posterFile, 'movies/posters');
            $newlyStoredPaths[] = $storedPoster;

            if ($posterPath !== null && $posterPath !== '') {
                $pathsToDeleteAfterCommit[] = $posterPath;
            }

            $posterPath = $storedPoster;
        } elseif ($removePoster && $posterPath !== null && $posterPath !== '') {
            $pathsToDeleteAfterCommit[] = $posterPath;
            $posterPath = null;
        } elseif (! $removePoster && $remotePosterUrl !== null) {
            $downloadedPoster = $this->mediaStorage->storePublicFromUrl($remotePosterUrl, 'movies/posters');

            if ($downloadedPoster !== null) {
                $newlyStoredPaths[] = $downloadedPoster;

                if ($posterPath !== null && $posterPath !== '') {
                    $pathsToDeleteAfterCommit[] = $posterPath;
                }

                $posterPath = $downloadedPoster;
            }
        }

        try {
            $savedMovie = DB::transaction(function () use (
                $validated,
                $castAvatarFiles,
                $movie,
                $actor,
                $isCreating,
                $posterPath,
                &$newlyStoredPaths,
                &$pathsToDeleteAfterCommit,
            ): Movie {
                $title = trim((string) ($validated['title'] ?? ''));
                $releaseDate = $this->normalizeString($validated['release_date'] ?? null);
                $releaseYear = isset($validated['release_year']) && is_numeric($validated['release_year'])
                    ? (int) $validated['release_year']
                    : ($releaseDate !== null ? Carbon::parse($releaseDate)->year : null);

                $attributes = [
                    'source' => $validated['source'],
                    'kinocheck_id' => $this->normalizeString($validated['kinocheck_id'] ?? null),
                    'tmdb_id' => array_key_exists('tmdb_id', $validated)
                        ? $this->normalizePositiveInt($validated['tmdb_id'])
                        : $movie?->tmdb_id,
                    'imdb_id' => array_key_exists('imdb_id', $validated)
                        ? $this->normalizeImdbId($validated['imdb_id'])
                        : $movie?->imdb_id,
                    'title' => $title,
                    'release_year' => $releaseYear,
                    'release_date' => $releaseDate,
                    'duration_minutes' => isset($validated['duration_minutes']) && is_numeric($validated['duration_minutes'])
                        ? (int) $validated['duration_minutes']
                        : null,
                    'synopsis' => $this->normalizeString($validated['synopsis'] ?? null),
                    'poster_path' => $posterPath,
                    'trailer_youtube_id' => $this->normalizeString($validated['trailer_youtube_id'] ?? null),
                    'trailer_url' => $this->normalizeString($validated['trailer_url'] ?? null),
                    'trailer_thumbnail_url' => array_key_exists('trailer_thumbnail_url', $validated)
                        ? $this->normalizeString($validated['trailer_thumbnail_url'])
                        : $movie?->trailer_thumbnail_url,
                    'genres' => $this->normalizeGenres($validated['genres'] ?? null),
                    'status' => $validated['status'],
                ];

                if ($isCreating) {
                    $attributes['slug'] = $this->generateUniqueSlug($title);
                    $attributes['created_by'] = $actor?->id;
                    $targetMovie = Movie::query()->create($attributes);
                } else {
                    $targetMovie = $movie;
                    $targetMovie->update($attributes);
                }

                $this->syncCasts(
                    $targetMovie,
                    is_array($validated['casts'] ?? null) ? $validated['casts'] : [],
                    $castAvatarFiles,
                    $newlyStoredPaths,
                    $pathsToDeleteAfterCommit,
                );

                return $targetMovie->load('movieCasts');
            });
        } catch (Throwable $exception) {
            foreach ($newlyStoredPaths as $path) {
                $this->mediaStorage->deletePublic($path);
            }

            throw $exception;
        }

        foreach (array_unique($pathsToDeleteAfterCommit) as $oldPath) {
            $this->mediaStorage->deletePublic($oldPath);
        }

        return $savedMovie;
    }

    /**
     * @param  array<int, mixed>  $castsInput
     * @param  array<int, UploadedFile|null>  $castAvatarFiles
     * @param  array<int, string>  $newlyStoredPaths
     * @param  array<int, string>  $pathsToDeleteAfterCommit
     */
    private function syncCasts(
        Movie $movie,
        array $castsInput,
        array $castAvatarFiles,
        array &$newlyStoredPaths,
        array &$pathsToDeleteAfterCommit,
    ): void {
        $existingCasts = $movie->movieCasts()->get()->keyBy('id');
        /** @var array<int, int> $keptCastIds */
        $keptCastIds = [];

        foreach ($castsInput as $index => $castItem) {
            if (! is_array($castItem)) {
                continue;
            }

            $actorName = trim((string) ($castItem['actor_name'] ?? ''));

            if ($actorName === '') {
                continue;
            }

            $castId = isset($castItem['id']) && is_numeric($castItem['id'])
                ? (int) $castItem['id']
                : null;
            /** @var MovieCast|null $existingCast */
            $existingCast = $castId !== null ? $existingCasts->get($castId) : null;

            $avatarPath = $existingCast?->avatar_path;
            $uploadedAvatar = $castAvatarFiles[$index] ?? null;

            if ($uploadedAvatar instanceof UploadedFile) {
                $storedAvatar = $this->mediaStorage->storePublic($uploadedAvatar, 'movies/casts');
                $newlyStoredPaths[] = $storedAvatar;

                if ($avatarPath !== null && $avatarPath !== '') {
                    $pathsToDeleteAfterCommit[] = $avatarPath;
                }

                $avatarPath = $storedAvatar;
            } elseif (($castItem['remove_avatar'] ?? false) === true && $avatarPath !== null && $avatarPath !== '') {
                $pathsToDeleteAfterCommit[] = $avatarPath;
                $avatarPath = null;
            }

            $payload = [
                'actor_name' => $actorName,
                'role_name' => $this->normalizeString($castItem['role_name'] ?? null),
                'avatar_path' => $avatarPath,
                'sort_order' => isset($castItem['sort_order']) && is_numeric($castItem['sort_order'])
                    ? (int) $castItem['sort_order']
                    : $index,
            ];

            if ($existingCast instanceof MovieCast) {
                $existingCast->update($payload);
                $keptCastIds[] = $existingCast->id;
            } else {
                $createdCast = $movie->movieCasts()->create($payload);
                $keptCastIds[] = $createdCast->id;
            }
        }

        foreach ($existingCasts as $existingCast) {
            if (! in_array($existingCast->id, $keptCastIds, true)) {
                if ($existingCast->avatar_path !== null && $existingCast->avatar_path !== '') {
                    $pathsToDeleteAfterCommit[] = $existingCast->avatar_path;
                }

                $existingCast->delete();
            }
        }
    }

    private function generateUniqueSlug(string $title): string
    {
        $baseSlug = Str::slug($title);

        if ($baseSlug === '') {
            $baseSlug = 'movie';
        }

        $slug = $baseSlug;
        $counter = 2;

        while (Movie::query()->where('slug', $slug)->exists()) {
            $slug = "{$baseSlug}-{$counter}";
            $counter++;
        }

        return $slug;
    }

    /**
     * @return array<int, string>|null
     */
    private function normalizeGenres(mixed $genres): ?array
    {
        if (! is_array($genres)) {
            return null;
        }

        $normalized = [];

        foreach ($genres as $genre) {
            if (is_string($genre)) {
                $trimmed = trim($genre);

                if ($trimmed !== '') {
                    $normalized[] = $trimmed;
                }
            }
        }

        $unique = array_values(array_unique($normalized));

        return $unique !== [] ? $unique : null;
    }

    private function normalizeImdbId(mixed $value): ?string
    {
        $normalized = $this->normalizeString($value);

        return $normalized !== null ? strtolower($normalized) : null;
    }

    private function normalizePositiveInt(mixed $value): ?int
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

    private function normalizeHttpUrl(mixed $value): ?string
    {
        $url = $this->normalizeString($value);

        if ($url === null || filter_var($url, FILTER_VALIDATE_URL) === false) {
            return null;
        }

        $scheme = strtolower((string) parse_url($url, PHP_URL_SCHEME));

        return in_array($scheme, ['http', 'https'], true) ? $url : null;
    }

    private function normalizeString(mixed $value): ?string
    {
        if (! is_string($value)) {
            return null;
        }

        $trimmed = trim($value);

        return $trimmed !== '' ? $trimmed : null;
    }
}
