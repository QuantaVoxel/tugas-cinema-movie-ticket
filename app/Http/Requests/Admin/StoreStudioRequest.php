<?php

namespace App\Http\Requests\Admin;

use App\Models\Studio;
use Illuminate\Contracts\Validation\ValidationRule;
use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Validation\Rule;
use Illuminate\Validation\Validator;

class StoreStudioRequest extends FormRequest
{
    public function authorize(): bool
    {
        return $this->user()?->isAdmin() ?? false;
    }

    protected function prepareForValidation(): void
    {
        $this->merge([
            'is_active' => $this->has('is_active') ? $this->boolean('is_active') : true,
        ]);
    }

    /**
     * @return array<string, ValidationRule|array<mixed>|string>
     */
    public function rules(): array
    {
        $cinemaId = $this->integer('cinema_id');
        $studio = $this->studioToUpdate();

        $uniqueNameRule = Rule::unique('studios', 'name')
            ->where(fn ($query) => $query->where('cinema_id', $cinemaId));

        if ($studio instanceof Studio) {
            $uniqueNameRule->ignore($studio->id);
        }

        return [
            'cinema_id' => ['required', 'integer', 'exists:cinemas,id'],
            'name' => ['required', 'string', 'max:80', $uniqueNameRule],
            'r1_seats_per_side' => ['required', 'integer', Rule::in([8, 9])],
            'is_active' => ['required', 'boolean'],
        ];
    }

    /**
     * @return array<int, callable(Validator): void>
     */
    public function after(): array
    {
        return [
            function (Validator $validator): void {
                $studio = $this->studioToUpdate();

                if (! $studio instanceof Studio) {
                    return;
                }

                $hasShowtimesOrBookings = $studio->showtimes()->exists()
                    || $studio->seats()->whereHas('bookingSeats')->exists();

                if (! $hasShowtimesOrBookings) {
                    return;
                }

                if ($this->integer('r1_seats_per_side') !== $studio->r1_seats_per_side) {
                    $validator->errors()->add(
                        'r1_seats_per_side',
                        'Konfigurasi kursi tidak dapat diubah karena studio sudah memiliki jadwal tayang atau pemesanan.',
                    );
                }

                if ($this->integer('cinema_id') !== $studio->cinema_id) {
                    $validator->errors()->add(
                        'cinema_id',
                        'Lokasi bioskop tidak dapat diubah karena studio sudah memiliki jadwal tayang atau pemesanan.',
                    );
                }
            },
        ];
    }

    /**
     * @return array<string, string>
     */
    public function messages(): array
    {
        return [
            'cinema_id.required' => 'Lokasi bioskop wajib dipilih.',
            'cinema_id.exists' => 'Lokasi bioskop tidak ditemukan.',
            'name.required' => 'Nama studio wajib diisi.',
            'name.unique' => 'Nama studio sudah digunakan pada lokasi bioskop ini.',
            'r1_seats_per_side.in' => 'Konfigurasi baris R1 hanya mendukung 8+8 (132 kursi) atau 9+9 (134 kursi).',
        ];
    }

    protected function studioToUpdate(): ?Studio
    {
        return null;
    }
}
