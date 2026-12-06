<?php

namespace App\Models;

use App\Enums\ShowtimeStatus;
use Database\Factories\ShowtimeFactory;
use Illuminate\Database\Eloquent\Attributes\Fillable;
use Illuminate\Database\Eloquent\Attributes\Scope;
use Illuminate\Database\Eloquent\Builder;
use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\HasMany;
use Illuminate\Support\Carbon;

/**
 * @property int $id
 * @property int $movie_id
 * @property int $studio_id
 * @property Carbon $show_date
 * @property Carbon $starts_at
 * @property Carbon $ends_at
 * @property int $regular_price
 * @property int $vip_price
 * @property ShowtimeStatus $status
 * @property Carbon|null $created_at
 * @property Carbon|null $updated_at
 * @property-read Movie $movie
 * @property-read Studio $studio
 */
#[Fillable([
    'movie_id',
    'studio_id',
    'show_date',
    'starts_at',
    'ends_at',
    'regular_price',
    'vip_price',
    'status',
])]
class Showtime extends Model
{
    /** @use HasFactory<ShowtimeFactory> */
    use HasFactory;

    /**
     * @var array<string, mixed>
     */
    protected $attributes = [
        'status' => ShowtimeStatus::Active->value,
    ];

    /**
     * @return array<string, string>
     */
    protected function casts(): array
    {
        return [
            'movie_id' => 'integer',
            'studio_id' => 'integer',
            'show_date' => 'date',
            'starts_at' => 'datetime',
            'ends_at' => 'datetime',
            'regular_price' => 'integer',
            'vip_price' => 'integer',
            'status' => ShowtimeStatus::class,
        ];
    }

    /**
     * @return BelongsTo<Movie, $this>
     */
    public function movie(): BelongsTo
    {
        return $this->belongsTo(Movie::class);
    }

    /**
     * @return BelongsTo<Studio, $this>
     */
    public function studio(): BelongsTo
    {
        return $this->belongsTo(Studio::class);
    }

    /**
     * @return HasMany<Booking, $this>
     */
    public function bookings(): HasMany
    {
        return $this->hasMany(Booking::class);
    }

    /**
     * @return HasMany<BookingSeat, $this>
     */
    public function bookingSeats(): HasMany
    {
        return $this->hasMany(BookingSeat::class);
    }

    /**
     * @param  Builder<Showtime>  $query
     */
    #[Scope]
    protected function active(Builder $query): void
    {
        $query->where('status', ShowtimeStatus::Active);
    }
}
