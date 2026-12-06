<?php

namespace Database\Factories;

use App\Enums\PaymentVerificationStatus;
use App\Models\Booking;
use App\Models\Payment;
use App\Models\PaymentMethod;
use Illuminate\Database\Eloquent\Factories\Factory;

/**
 * @extends Factory<Payment>
 */
class PaymentFactory extends Factory
{
    /**
     * @return array<string, mixed>
     */
    public function definition(): array
    {
        return [
            'booking_id' => Booking::factory(),
            'payment_method_id' => PaymentMethod::factory(),
            'payment_method_snapshot' => [
                'name' => 'Bank BCA',
                'type' => 'bank_transfer',
                'account_number' => '1234567890',
                'account_holder' => 'PT Cinema Ticket Nusantara',
            ],
            'amount' => 50000,
            'proof_path' => 'payment-proofs/2026-12/sample-proof.jpg',
            'proof_mime' => 'image/jpeg',
            'proof_size' => 102400,
            'sender_name' => fake()->name(),
            'customer_note' => null,
            'status' => PaymentVerificationStatus::Pending,
            'admin_note' => null,
            'uploaded_at' => now(),
            'reviewed_by' => null,
            'reviewed_at' => null,
        ];
    }
}
