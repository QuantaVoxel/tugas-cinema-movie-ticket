<?php

namespace App\Models;

use App\Enums\PaymentVerificationStatus;
use Database\Factories\PaymentFactory;
use Illuminate\Database\Eloquent\Attributes\Fillable;
use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Support\Carbon;

/**
 * @property int $id
 * @property int $booking_id
 * @property int $payment_method_id
 * @property array<string, string|null> $payment_method_snapshot
 * @property int $amount
 * @property string $proof_path
 * @property string $proof_mime
 * @property int $proof_size
 * @property string|null $sender_name
 * @property string|null $customer_note
 * @property PaymentVerificationStatus $status
 * @property string|null $admin_note
 * @property Carbon $uploaded_at
 * @property int|null $reviewed_by
 * @property Carbon|null $reviewed_at
 * @property Carbon|null $created_at
 * @property Carbon|null $updated_at
 * @property-read Booking $booking
 * @property-read PaymentMethod $paymentMethod
 * @property-read User|null $reviewer
 */
#[Fillable([
    'booking_id',
    'payment_method_id',
    'payment_method_snapshot',
    'amount',
    'proof_path',
    'proof_mime',
    'proof_size',
    'sender_name',
    'customer_note',
    'status',
    'admin_note',
    'uploaded_at',
    'reviewed_by',
    'reviewed_at',
])]
class Payment extends Model
{
    /** @use HasFactory<PaymentFactory> */
    use HasFactory;

    /**
     * @var array<string, mixed>
     */
    protected $attributes = [
        'status' => PaymentVerificationStatus::Pending->value,
    ];

    /**
     * @return array<string, string>
     */
    protected function casts(): array
    {
        return [
            'booking_id' => 'integer',
            'payment_method_id' => 'integer',
            'payment_method_snapshot' => 'array',
            'amount' => 'integer',
            'proof_size' => 'integer',
            'status' => PaymentVerificationStatus::class,
            'uploaded_at' => 'datetime',
            'reviewed_by' => 'integer',
            'reviewed_at' => 'datetime',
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
     * @return BelongsTo<PaymentMethod, $this>
     */
    public function paymentMethod(): BelongsTo
    {
        return $this->belongsTo(PaymentMethod::class);
    }

    /**
     * @return BelongsTo<User, $this>
     */
    public function reviewer(): BelongsTo
    {
        return $this->belongsTo(User::class, 'reviewed_by');
    }
}
