<?php

namespace App\Models;

use App\Enums\BookingStatus;
use Database\Factories\BookingFactory;
use Illuminate\Database\Eloquent\Attributes\Fillable;
use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\HasMany;
use Illuminate\Database\Eloquent\Relations\HasOne;
use Illuminate\Support\Carbon;

/**
 * @property int $id
 * @property string $booking_code
 * @property string|null $eticket_code
 * @property int $user_id
 * @property int $showtime_id
 * @property int $seat_count
 * @property int $total_amount
 * @property string $currency
 * @property BookingStatus $status
 * @property Carbon|null $expires_at
 * @property Carbon|null $submitted_at
 * @property int|null $verified_by
 * @property Carbon|null $verified_at
 * @property string|null $rejection_reason
 * @property Carbon|null $cancelled_at
 * @property Carbon|null $created_at
 * @property Carbon|null $updated_at
 * @property-read User $user
 * @property-read Showtime $showtime
 * @property-read User|null $verifier
 * @property-read Payment|null $latestPayment
 */
#[Fillable([
    'booking_code',
    'eticket_code',
    'user_id',
    'showtime_id',
    'seat_count',
    'total_amount',
    'currency',
    'status',
    'expires_at',
    'submitted_at',
    'verified_by',
    'verified_at',
    'rejection_reason',
    'cancelled_at',
])]
class Booking extends Model
{
    /** @use HasFactory<BookingFactory> */
    use HasFactory;

    /**
     * @var array<string, mixed>
     */
    protected $attributes = [
        'currency' => 'IDR',
        'status' => BookingStatus::PendingPayment->value,
    ];

    /**
     * @return array<string, string>
     */
    protected function casts(): array
    {
        return [
            'user_id' => 'integer',
            'showtime_id' => 'integer',
            'seat_count' => 'integer',
            'total_amount' => 'integer',
            'status' => BookingStatus::class,
            'expires_at' => 'datetime',
            'submitted_at' => 'datetime',
            'verified_by' => 'integer',
            'verified_at' => 'datetime',
            'cancelled_at' => 'datetime',
        ];
    }

    /**
     * @return BelongsTo<User, $this>
     */
    public function user(): BelongsTo
    {
        return $this->belongsTo(User::class);
    }

    /**
     * @return BelongsTo<Showtime, $this>
     */
    public function showtime(): BelongsTo
    {
        return $this->belongsTo(Showtime::class);
    }

    /**
     * @return BelongsTo<User, $this>
     */
    public function verifier(): BelongsTo
    {
        return $this->belongsTo(User::class, 'verified_by');
    }

    /**
     * @return HasMany<BookingSeat, $this>
     */
    public function bookingSeats(): HasMany
    {
        return $this->hasMany(BookingSeat::class);
    }

    /**
     * @return HasMany<BookingSeat, $this>
     */
    public function seats(): HasMany
    {
        return $this->bookingSeats();
    }

    /**
     * @return HasMany<Payment, $this>
     */
    public function payments(): HasMany
    {
        return $this->hasMany(Payment::class);
    }

    /**
     * @return HasOne<Payment, $this>
     */
    public function latestPayment(): HasOne
    {
        return $this->hasOne(Payment::class)->latestOfMany();
    }
}
