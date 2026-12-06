<?php

namespace App\Models;

use Database\Factories\StudioFactory;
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
 * @property int $cinema_id
 * @property string $name
 * @property int $regular_rows
 * @property int $r1_seats_per_side
 * @property int $regular_seats_per_side
 * @property int $vip_seats_per_side
 * @property int $total_seats
 * @property bool $is_active
 * @property Carbon|null $created_at
 * @property Carbon|null $updated_at
 * @property-read Cinema $cinema
 */
#[Fillable([
    'cinema_id',
    'name',
    'regular_rows',
    'r1_seats_per_side',
    'regular_seats_per_side',
    'vip_seats_per_side',
    'total_seats',
    'is_active',
])]
class Studio extends Model
{
    /** @use HasFactory<StudioFactory> */
    use HasFactory;

    /**
     * @var array<string, mixed>
     */
    protected $attributes = [
        'regular_rows' => 7,
        'r1_seats_per_side' => 8,
        'regular_seats_per_side' => 9,
        'vip_seats_per_side' => 4,
        'total_seats' => 132,
        'is_active' => true,
    ];

    /**
     * @return array<string, string>
     */
    protected function casts(): array
    {
        return [
            'cinema_id' => 'integer',
            'regular_rows' => 'integer',
            'r1_seats_per_side' => 'integer',
            'regular_seats_per_side' => 'integer',
            'vip_seats_per_side' => 'integer',
            'total_seats' => 'integer',
            'is_active' => 'boolean',
        ];
    }

    /**
     * @return BelongsTo<Cinema, $this>
     */
    public function cinema(): BelongsTo
    {
        return $this->belongsTo(Cinema::class);
    }

    /**
     * @return HasMany<Seat, $this>
     */
    public function seats(): HasMany
    {
        return $this->hasMany(Seat::class)->orderBy('row_order')->orderBy('display_order');
    }

    /**
     * @return HasMany<Showtime, $this>
     */
    public function showtimes(): HasMany
    {
        return $this->hasMany(Showtime::class);
    }

    /**
     * @param  Builder<Studio>  $query
     */
    #[Scope]
    protected function active(Builder $query): void
    {
        $query->where('is_active', true);
    }
}
