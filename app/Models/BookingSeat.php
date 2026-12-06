<?php

namespace App\Models;

use App\Enums\SeatLockStatus;
use App\Enums\SeatType;
use Database\Factories\BookingSeatFactory;
use Illuminate\Database\Eloquent\Attributes\Fillable;
use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Support\Carbon;

/**
 * @property int $id
 * @property int $booking_id
 * @property int $showtime_id
 * @property int $seat_id
 * @property string $seat_code
 * @property SeatType $seat_type
 * @property int $unit_price
 * @property SeatLockStatus $lock_status
 * @property int|null $is_active
 * @property Carbon|null $created_at
 * @property Carbon|null $updated_at
 * @property-read Booking $booking
 * @property-read Showtime $showtime
 * @property-read Seat $seat
 */
#[Fillable([
    'booking_id',
    'showtime_id',
    'seat_id',
    'seat_code',
    'seat_type',
    'unit_price',
    'lock_status',
    'is_active',
])]
class BookingSeat extends Model
{
    /** @use HasFactory<BookingSeatFactory> */
    use HasFactory;

    /**
     * @var array<string, mixed>
     */
    protected $attributes = [
        'lock_status' => SeatLockStatus::Reserved->value,
        'is_active' => 1,
    ];

    /**
     * @return array<string, string>
     */
    protected function casts(): array
    {
        return [
            'booking_id' => 'integer',
            'showtime_id' => 'integer',
            'seat_id' => 'integer',
            'seat_type' => SeatType::class,
            'unit_price' => 'integer',
            'lock_status' => SeatLockStatus::class,
            'is_active' => 'integer',
        ];
    }

    /**
     * @return BelongsTo<Booking, $this>
     */
    public function booking(): BelongsTo
    {
        return $this->belongsTo(Booking::class);
    }

    /**
     * @return BelongsTo<Showtime, $this>
     */
    public function showtime(): BelongsTo
    {
        return $this->belongsTo(Showtime::class);
    }

    /**
     * @return BelongsTo<Seat, $this>
     */
    public function seat(): BelongsTo
    {
        return $this->belongsTo(Seat::class);
    }
}
