<?php

namespace App\Models;

use App\Enums\SeatSide;
use App\Enums\SeatType;
use Database\Factories\SeatFactory;
use Illuminate\Database\Eloquent\Attributes\Fillable;
use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\HasMany;
use Illuminate\Support\Carbon;

/**
 * @property int $id
 * @property int $studio_id
 * @property string $row_label
 * @property string $row_code
 * @property int $row_order
 * @property int $seat_number
 * @property SeatSide $side
 * @property SeatType $seat_type
 * @property string $seat_code
 * @property bool $is_inset
 * @property int $display_order
 * @property Carbon|null $created_at
 * @property Carbon|null $updated_at
 * @property-read Studio $studio
 */
#[Fillable([
    'studio_id',
    'row_label',
    'row_code',
    'row_order',
    'seat_number',
    'side',
    'seat_type',
    'seat_code',
    'is_inset',
    'display_order',
])]
class Seat extends Model
{
    /** @use HasFactory<SeatFactory> */
    use HasFactory;

    /**
     * @var array<string, mixed>
     */
    protected $attributes = [
        'seat_type' => SeatType::Regular->value,
        'is_inset' => false,
        'display_order' => 0,
    ];

    /**
     * @return array<string, string>
     */
    protected function casts(): array
    {
        return [
            'studio_id' => 'integer',
            'row_order' => 'integer',
            'seat_number' => 'integer',
            'side' => SeatSide::class,
            'seat_type' => SeatType::class,
            'is_inset' => 'boolean',
            'display_order' => 'integer',
        ];
    }

    /**
     * @return BelongsTo<Studio, $this>
     */
    public function studio(): BelongsTo
    {
        return $this->belongsTo(Studio::class);
    }

    /**
     * @return HasMany<BookingSeat, $this>
     */
    public function bookingSeats(): HasMany
    {
        return $this->hasMany(BookingSeat::class);
    }
}
