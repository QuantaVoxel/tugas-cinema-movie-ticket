<?php

namespace App\Models;

use App\Enums\MovieSource;
use App\Enums\MovieStatus;
use App\Services\Storage\MediaStorageService;
use Database\Factories\MovieFactory;
use Illuminate\Database\Eloquent\Attributes\Fillable;
use Illuminate\Database\Eloquent\Attributes\Scope;
use Illuminate\Database\Eloquent\Builder;
use Illuminate\Database\Eloquent\Casts\Attribute;
use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\HasMany;
use Illuminate\Support\Carbon;

/**
 * @property int $id
 * @property MovieSource $source
 * @property string|null $kinocheck_id
 * @property int|null $tmdb_id
 * @property string|null $imdb_id
 * @property string $title
 * @property string $slug
 * @property int|null $release_year
 * @property Carbon|null $release_date
 * @property int|null $duration_minutes
 * @property string|null $synopsis
 * @property string|null $poster_path
 * @property string|null $trailer_youtube_id
 * @property string|null $trailer_url
 * @property string|null $trailer_thumbnail_url
 * @property array<int, string>|null $genres
 * @property MovieStatus $status
 * @property int|null $created_by
 * @property Carbon|null $created_at
 * @property Carbon|null $updated_at
 * @property-read string|null $poster_url
 * @property-read User|null $creator
 */
#[Fillable([
    'source',
    'kinocheck_id',
    'tmdb_id',
    'imdb_id',
    'title',
    'slug',
    'release_year',
    'release_date',
    'duration_minutes',
    'synopsis',
    'poster_path',
    'trailer_youtube_id',
    'trailer_url',
    'trailer_thumbnail_url',
    'genres',
    'status',
    'created_by',
])]
class Movie extends Model
{
    /** @use HasFactory<MovieFactory> */
    use HasFactory;

    /**
     * @var array<string, mixed>
     */
    protected $attributes = [
        'source' => MovieSource::Manual->value,
        'status' => MovieStatus::Draft->value,
    ];

    /**
     * @return array<string, string>
     */
    protected function casts(): array
    {
        return [
            'source' => MovieSource::class,
            'tmdb_id' => 'integer',
            'release_year' => 'integer',
            'release_date' => 'date',
            'duration_minutes' => 'integer',
            'genres' => 'array',
            'status' => MovieStatus::class,
            'created_by' => 'integer',
        ];
    }

    /**
     * @return BelongsTo<User, $this>
     */
    public function creator(): BelongsTo
    {
        return $this->belongsTo(User::class, 'created_by');
    }

    /**
     * @return HasMany<MovieCast, $this>
     */
    public function movieCasts(): HasMany
    {
        return $this->hasMany(MovieCast::class)->orderBy('sort_order');
    }

    /**
     * @return HasMany<Showtime, $this>
     */
    public function showtimes(): HasMany
    {
        return $this->hasMany(Showtime::class);
    }

    /**
     * @param  Builder<Movie>  $query
     */
    #[Scope]
    protected function nowPlaying(Builder $query): void
    {
        $query->where('status', MovieStatus::NowPlaying);
    }

    /**
     * Determine whether the movie has a usable poster source for publication or scheduling.
     */
    public function hasPosterSource(): bool
    {
        return trim((string) $this->poster_path) !== ''
            || trim((string) $this->trailer_thumbnail_url) !== '';
    }

    /**
     * Determine whether the movie satisfies all requirements to be scheduled as an active showtime.
     */
    public function isSchedulable(): bool
    {
        return $this->status === MovieStatus::NowPlaying
            && trim((string) $this->synopsis) !== ''
            && (int) $this->duration_minutes > 0
            && $this->hasPosterSource();
    }

    /**
     * @return Attribute<string|null, never>
     */
    protected function posterUrl(): Attribute
    {
        return Attribute::get(function (): ?string {
            $posterPath = trim((string) $this->poster_path);

            if ($posterPath !== '') {
                return MediaStorageService::resolvePublicUrl($posterPath);
            }

            $thumbnailUrl = trim((string) $this->trailer_thumbnail_url);

            if ($thumbnailUrl !== '') {
                return $thumbnailUrl;
            }

            $youtubeId = trim((string) $this->trailer_youtube_id);

            if ($youtubeId !== '') {
                return "https://i.ytimg.com/vi/{$youtubeId}/hqdefault.jpg";
            }

            return null;
        });
    }
}
