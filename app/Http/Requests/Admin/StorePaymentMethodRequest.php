<?php

namespace App\Http\Requests\Admin;

use App\Enums\PaymentMethodType;
use App\Models\User;
use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Validation\Rule;

class StorePaymentMethodRequest extends FormRequest
{
    public function authorize(): bool
    {
        $user = $this->user();

        return $user instanceof User && $user->isAdmin();
    }

    protected function prepareForValidation(): void
    {
        $isActive = $this->input('is_active');

        if ($isActive === 'true') {
            $isActive = true;
        } elseif ($isActive === 'false') {
            $isActive = false;
        }

        $this->merge([
            'account_number' => $this->normalizeNullableString($this->input('account_number')),
            'account_holder' => $this->normalizeNullableString($this->input('account_holder')),
            'instructions' => $this->normalizeNullableString($this->input('instructions')),
            'is_active' => $isActive ?? true,
            'sort_order' => $this->filled('sort_order') ? $this->input('sort_order') : 0,
        ]);
    }

    /**
     * @return array<string, array<int, mixed>>
     */
    public function rules(): array
    {
        return [
            'name' => ['required', 'string', 'max:100'],
            'type' => ['required', 'string', Rule::enum(PaymentMethodType::class)],
            'account_number' => [
                Rule::requiredIf(fn (): bool => $this->requiresAccountDetails()),
                'nullable',
                'string',
                'max:100',
            ],
            'account_holder' => [
                Rule::requiredIf(fn (): bool => $this->requiresAccountDetails()),
                'nullable',
                'string',
                'max:120',
            ],
            'qr_code' => [
                Rule::requiredIf(fn (): bool => $this->isQrUploadRequired()),
                'nullable',
                'image',
                'mimes:jpeg,png,webp',
                'max:2048',
            ],
            'instructions' => ['nullable', 'string', 'max:2000'],
            'is_active' => ['required', 'boolean'],
            'sort_order' => ['required', 'integer', 'min:0', 'max:65535'],
        ];
    }

    /**
     * @return array<string, string>
     */
    public function messages(): array
    {
        return [
            'name.required' => 'Nama metode pembayaran wajib diisi.',
            'type.required' => 'Tipe metode pembayaran wajib dipilih.',
            'account_number.required' => 'Nomor rekening atau ID e-wallet wajib diisi.',
            'account_holder.required' => 'Nama pemilik rekening atau akun wajib diisi.',
            'qr_code.required' => 'Gambar QR Code wajib diunggah untuk metode QRIS.',
            'qr_code.image' => 'Berkas QR Code harus berupa gambar yang valid.',
            'qr_code.mimes' => 'Format gambar QR Code harus JPEG, PNG, atau WebP.',
            'qr_code.max' => 'Ukuran gambar QR Code maksimal 2 MB.',
            'sort_order.integer' => 'Urutan tampil harus berupa angka.',
            'sort_order.min' => 'Urutan tampil minimal 0.',
        ];
    }

    protected function requiresAccountDetails(): bool
    {
        return in_array($this->input('type'), [
            PaymentMethodType::BankTransfer->value,
            PaymentMethodType::EWallet->value,
        ], true);
    }

    protected function isQrUploadRequired(): bool
    {
        return $this->input('type') === PaymentMethodType::Qris->value;
    }

    private function normalizeNullableString(mixed $value): ?string
    {
        if (! is_string($value)) {
            return null;
        }

        $trimmed = trim($value);

        return $trimmed === '' ? null : $trimmed;
    }
}
