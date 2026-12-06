<?php

namespace App\Http\Requests\Customer;

use App\Models\Cinema;
use App\Models\User;
use Illuminate\Contracts\Validation\ValidationRule;
use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Support\Str;
use Illuminate\Validation\Rule;

class UpdateSettingsRequest extends FormRequest
{
    public function authorize(): bool
    {
        return $this->user() !== null;
    }

    protected function prepareForValidation(): void
    {
        $email = $this->input('email');
        $phone = $this->input('phone');
        $defaultCinemaId = $this->input('default_cinema_id');

        $this->merge([
            'email' => is_string($email) ? Str::lower(trim($email)) : $email,
            'phone' => is_string($phone) && trim($phone) !== '' ? trim($phone) : null,
            'default_cinema_id' => $defaultCinemaId !== null && $defaultCinemaId !== '' ? $defaultCinemaId : null,
        ]);
    }

    /**
     * @return array<string, ValidationRule|array<mixed>|string>
     */
    public function rules(): array
    {
        /** @var User|null $user */
        $user = $this->user();

        return [
            'name' => ['required', 'string', 'max:255'],
            'email' => [
                'required',
                'string',
                'email',
                'max:255',
                Rule::unique(User::class)->ignore($user?->id),
            ],
            'phone' => ['nullable', 'string', 'max:30'],
            'default_cinema_id' => [
                'nullable',
                'integer',
                Rule::exists(Cinema::class, 'id')->where('is_active', true),
            ],
            'avatar' => ['nullable', 'image', 'mimes:jpeg,jpg,png,webp', 'max:1024'],
            'remove_avatar' => ['nullable', 'boolean'],
        ];
    }

    /**
     * @return array<string, string>
     */
    public function messages(): array
    {
        return [
            'name.required' => 'Nama lengkap wajib diisi.',
            'email.required' => 'Email wajib diisi.',
            'email.email' => 'Format email tidak valid.',
            'email.unique' => 'Email sudah digunakan oleh akun lain.',
            'phone.max' => 'Nomor HP maksimal 30 karakter.',
            'default_cinema_id.exists' => 'Lokasi bioskop yang dipilih tidak tersedia atau tidak aktif.',
            'avatar.image' => 'Berkas avatar harus berupa gambar yang valid.',
            'avatar.mimes' => 'Avatar harus berformat JPEG, PNG, atau WebP.',
            'avatar.max' => 'Ukuran avatar maksimal 1 MB.',
        ];
    }
}
