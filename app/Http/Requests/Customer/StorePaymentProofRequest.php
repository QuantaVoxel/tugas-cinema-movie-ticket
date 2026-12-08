<?php

namespace App\Http\Requests\Customer;

use App\Models\Booking;
use App\Models\User;
use Illuminate\Contracts\Validation\ValidationRule;
use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Validation\Rule;
use Illuminate\Validation\Rules\File;

class StorePaymentProofRequest extends FormRequest
{
    public function authorize(): bool
    {
        $user = $this->user();
        $booking = $this->route('booking');

        return $user instanceof User
            && $user->isCustomer()
            && $booking instanceof Booking
            && $user->can('uploadProof', $booking);
    }

    protected function prepareForValidation(): void
    {
        $this->merge([
            'sender_name' => $this->normalizeNullableString($this->input('sender_name')),
            'customer_note' => $this->normalizeNullableString($this->input('customer_note')),
        ]);
    }

    /**
     * @return array<string, ValidationRule|array<mixed>|string>
     */
    public function rules(): array
    {
        return [
            'payment_method_id' => [
                'required',
                'integer',
                Rule::exists('payment_methods', 'id')->where('is_active', true),
            ],
            'proof' => [
                'required',
                File::types(['jpg', 'jpeg', 'png', 'webp', 'pdf'])->max(5 * 1024),
            ],
            'sender_name' => ['nullable', 'string', 'max:120'],
            'customer_note' => ['nullable', 'string', 'max:1000'],
        ];
    }

    /**
     * @return array<string, string>
     */
    public function messages(): array
    {
        return [
            'payment_method_id.required' => 'Pilih metode pembayaran yang Anda gunakan.',
            'payment_method_id.integer' => 'Metode pembayaran tidak valid.',
            'payment_method_id.exists' => 'Metode pembayaran tidak ditemukan atau sudah tidak aktif.',
            'proof.required' => 'Berkas bukti pembayaran wajib diunggah.',
            'proof.file' => 'Bukti pembayaran harus berupa berkas yang valid.',
            'proof.mimes' => 'Format bukti pembayaran harus JPG, JPEG, PNG, WebP, atau PDF.',
            'proof.max' => 'Ukuran bukti pembayaran maksimal 5 MB.',
            'sender_name.max' => 'Nama pengirim maksimal 120 karakter.',
            'customer_note.max' => 'Catatan tambahan maksimal 1000 karakter.',
        ];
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
