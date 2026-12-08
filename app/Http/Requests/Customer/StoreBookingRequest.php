<?php

namespace App\Http\Requests\Customer;

use App\Models\User;
use Illuminate\Contracts\Validation\ValidationRule;
use Illuminate\Foundation\Http\FormRequest;

class StoreBookingRequest extends FormRequest
{
    public function authorize(): bool
    {
        $user = $this->user();

        return $user instanceof User && $user->isCustomer();
    }

    protected function prepareForValidation(): void
    {
        $seatIds = $this->input('seat_ids');

        if (is_array($seatIds)) {
            $normalized = array_map(
                static fn (mixed $id): mixed => is_numeric($id) ? (int) $id : $id,
                $seatIds,
            );

            $this->merge([
                'seat_ids' => array_values($normalized),
            ]);
        }
    }

    /**
     * @return array<string, ValidationRule|array<mixed>|string>
     */
    public function rules(): array
    {
        $maxSeats = max(1, (int) config('cinema.max_seats_per_booking', 6));

        return [
            'showtime_id' => ['required', 'integer', 'exists:showtimes,id'],
            'seat_ids' => ['required', 'array', 'min:1', "max:{$maxSeats}"],
            'seat_ids.*' => ['required', 'integer', 'distinct', 'exists:seats,id'],
        ];
    }

    /**
     * @return array<string, string>
     */
    public function messages(): array
    {
        $maxSeats = max(1, (int) config('cinema.max_seats_per_booking', 6));

        return [
            'showtime_id.required' => 'Jadwal tayang wajib dipilih.',
            'showtime_id.integer' => 'Jadwal tayang tidak valid.',
            'showtime_id.exists' => 'Jadwal tayang tidak ditemukan.',
            'seat_ids.required' => 'Pilih minimal 1 kursi sebelum melakukan checkout.',
            'seat_ids.array' => 'Format daftar kursi tidak valid.',
            'seat_ids.min' => 'Pilih minimal 1 kursi sebelum melakukan checkout.',
            'seat_ids.max' => "Maksimal {$maxSeats} kursi dalam satu pesanan.",
            'seat_ids.*.integer' => 'ID kursi tidak valid.',
            'seat_ids.*.distinct' => 'Terdapat duplikasi kursi dalam pesanan.',
            'seat_ids.*.exists' => 'Kursi yang dipilih tidak ditemukan.',
        ];
    }
}
