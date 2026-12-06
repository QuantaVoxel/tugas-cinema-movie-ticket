<?php

namespace Database\Seeders;

use App\Enums\PaymentMethodType;
use App\Models\PaymentMethod;
use Illuminate\Database\Seeder;
use Illuminate\Support\Facades\Storage;

class PaymentMethodSeeder extends Seeder
{
    /**
     * Seed default manual payment methods.
     */
    public function run(): void
    {
        $qrisPath = 'payment-methods/qr/qris-cinema-placeholder.svg';

        if (! Storage::disk('public')->exists($qrisPath)) {
            Storage::disk('public')->put($qrisPath, $this->placeholderQrisSvg());
        }

        $methods = [
            [
                'name' => 'Bank BCA',
                'type' => PaymentMethodType::BankTransfer,
                'account_number' => '8830192837',
                'account_holder' => 'PT Cinema Ticket Nusantara',
                'qr_code_path' => null,
                'instructions' => 'Transfer tepat sesuai total tagihan ke rekening BCA di atas, lalu unggah bukti transfer.',
                'is_active' => true,
                'sort_order' => 1,
            ],
            [
                'name' => 'GoPay',
                'type' => PaymentMethodType::EWallet,
                'account_number' => '081299887766',
                'account_holder' => 'Cinema Ticket Official',
                'qr_code_path' => null,
                'instructions' => 'Kirim saldo GoPay sesuai nominal tagihan dan lampirkan tangkapan layar transaksi berhasil.',
                'is_active' => true,
                'sort_order' => 2,
            ],
            [
                'name' => 'QRIS Cinema',
                'type' => PaymentMethodType::Qris,
                'account_number' => null,
                'account_holder' => 'Cinema Ticket Nusantara',
                'qr_code_path' => $qrisPath,
                'instructions' => 'Pindai QRIS menggunakan aplikasi bank atau e-wallet Anda, kemudian unggah bukti pembayaran.',
                'is_active' => true,
                'sort_order' => 3,
            ],
        ];

        foreach ($methods as $method) {
            PaymentMethod::query()->updateOrCreate(
                ['name' => $method['name']],
                $method,
            );
        }
    }

    private function placeholderQrisSvg(): string
    {
        return <<<'SVG'
<svg xmlns="http://www.w3.org/2000/svg" width="240" height="240" viewBox="0 0 240 240" fill="none">
  <rect width="240" height="240" rx="16" fill="#FFFFFF"/>
  <rect x="24" y="24" width="60" height="60" rx="8" stroke="#23262D" stroke-width="8"/>
  <rect x="42" y="42" width="24" height="24" rx="4" fill="#23262D"/>
  <rect x="156" y="24" width="60" height="60" rx="8" stroke="#23262D" stroke-width="8"/>
  <rect x="174" y="42" width="24" height="24" rx="4" fill="#23262D"/>
  <rect x="24" y="156" width="60" height="60" rx="8" stroke="#23262D" stroke-width="8"/>
  <rect x="42" y="174" width="24" height="24" rx="4" fill="#23262D"/>
  <rect x="104" y="32" width="16" height="16" fill="#23262D"/>
  <rect x="128" y="56" width="16" height="16" fill="#23262D"/>
  <rect x="104" y="104" width="32" height="32" rx="6" fill="#E8402F"/>
  <rect x="156" y="104" width="16" height="16" fill="#23262D"/>
  <rect x="188" y="128" width="24" height="24" fill="#23262D"/>
  <rect x="112" y="164" width="24" height="24" fill="#23262D"/>
  <rect x="156" y="164" width="16" height="48" fill="#23262D"/>
  <rect x="188" y="188" width="28" height="24" fill="#23262D"/>
</svg>
SVG;
    }
}
