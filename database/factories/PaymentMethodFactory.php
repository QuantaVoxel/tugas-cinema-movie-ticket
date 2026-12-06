<?php

namespace Database\Factories;

use App\Enums\PaymentMethodType;
use App\Models\PaymentMethod;
use Illuminate\Database\Eloquent\Factories\Factory;

/**
 * @extends Factory<PaymentMethod>
 */
class PaymentMethodFactory extends Factory
{
    /**
     * @return array<string, mixed>
     */
    public function definition(): array
    {
        return [
            'name' => 'Bank BCA',
            'type' => PaymentMethodType::BankTransfer,
            'account_number' => fake()->numerify('##########'),
            'account_holder' => 'PT Cinema Ticket Nusantara',
            'qr_code_path' => null,
            'instructions' => 'Transfer nominal sesuai tagihan lalu unggah bukti transfer.',
            'is_active' => true,
            'sort_order' => 0,
        ];
    }

    public function qris(): static
    {
        return $this->state(fn (array $attributes): array => [
            'name' => 'QRIS Cinema',
            'type' => PaymentMethodType::Qris,
            'account_number' => null,
            'qr_code_path' => 'payment-methods/qr/qris-cinema.svg',
        ]);
    }
}
