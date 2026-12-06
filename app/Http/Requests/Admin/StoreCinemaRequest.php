<?php

namespace App\Http\Requests\Admin;

use Illuminate\Contracts\Validation\ValidationRule;
use Illuminate\Foundation\Http\FormRequest;

class StoreCinemaRequest extends FormRequest
{
    public function authorize(): bool
    {
        return $this->user()?->isAdmin() ?? false;
    }

    protected function prepareForValidation(): void
    {
        $timezone = $this->input('timezone');

        $this->merge([
            'timezone' => is_string($timezone) && trim($timezone) !== '' ? trim($timezone) : 'Asia/Jakarta',
            'is_active' => $this->has('is_active') ? $this->boolean('is_active') : true,
        ]);
    }

    /**
     * @return array<string, ValidationRule|array<mixed>|string>
     */
    public function rules(): array
    {
        return [
            'name' => ['required', 'string', 'max:120'],
            'city' => ['required', 'string', 'max:100'],
            'address' => ['nullable', 'string', 'max:1000'],
            'timezone' => ['required', 'string', 'max:64', 'timezone:all'],
            'is_active' => ['required', 'boolean'],
        ];
    }

    /**
     * @return array<string, string>
     */
    public function messages(): array
    {
        return [
            'name.required' => 'Nama lokasi bioskop wajib diisi.',
            'city.required' => 'Kota lokasi bioskop wajib diisi.',
            'timezone.timezone' => 'Timezone bioskop harus berupa zona waktu IANA yang valid.',
        ];
    }
}
