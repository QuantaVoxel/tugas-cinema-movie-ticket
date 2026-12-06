<?php

namespace App\Http\Requests\Admin;

use App\Enums\MovieStatus;
use App\Enums\ShowtimeStatus;
use App\Models\Movie;
use App\Models\Showtime;
use App\Models\Studio;
use Illuminate\Contracts\Validation\ValidationRule;
use Illuminate\Database\Eloquent\Builder;
use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Support\Carbon;
use Illuminate\Validation\Rule;
use Illuminate\Validation\Validator;
use Throwable;

class StoreShowtimeRequest extends FormRequest
{
    public function authorize(): bool
    {
        return $this->user()?->isAdmin() ?? false;
    }

    protected function prepareForValidation(): void
    {
        $status = $this->input('status');
        $showDate = $this->input('show_date');
        $startTime = $this->input('start_time');
        $startsAtInput = $this->input('starts_at');

        if (is_string($startsAtInput) && trim($startsAtInput) !== '' && (! is_string($showDate) || trim($showDate) === '' || ! is_string($startTime) || trim($startTime) === '')) {
            $studio = Studio::query()->with('cinema')->find($this->integer('studio_id'));
            $timezone = $studio?->cinema?->timezone ?: 'Asia/Jakarta';

            try {
                $parsed = Carbon::parse($startsAtInput, $timezone)->setTimezone($timezone);
                $showDate = $parsed->toDateString();
                $startTime = $parsed->format('H:i');
            } catch (Throwable) {
                // Leave original values for regular validation to reject cleanly.
            }
        }

        $this->merge([
            'show_date' => is_string($showDate) ? trim($showDate) : $showDate,
            'start_time' => is_string($startTime) ? trim($startTime) : $startTime,
            'status' => is_string($status) && trim($status) !== '' ? trim($status) : ShowtimeStatus::Active->value,
        ]);
    }

    /**
     * @return array<string, ValidationRule|array<mixed>|string>
     */
    public function rules(): array
    {
        return [
            'movie_id' => ['required', 'integer', 'exists:movies,id'],
            'studio_id' => ['required', 'integer', 'exists:studios,id'],
            'show_date' => ['required', 'date_format:Y-m-d'],
            'start_time' => ['required', 'date_format:H:i'],
            'regular_price' => ['required', 'integer', 'min:0'],
            'vip_price' => ['required', 'integer', 'min:0'],
            'status' => ['required', Rule::enum(ShowtimeStatus::class)],
        ];
    }

    /**
     * @return array<int, callable(Validator): void>
     */
    public function after(): array
    {
        return [
            function (Validator $validator): void {
                if ($validator->errors()->isNotEmpty()) {
                    return;
                }

                $movie = Movie::query()->find($this->integer('movie_id'));
                $studio = Studio::query()->with('cinema')->find($this->integer('studio_id'));

                if (! $movie instanceof Movie || ! $studio instanceof Studio) {
                    return;
                }

                $status = ShowtimeStatus::tryFrom((string) $this->input('status')) ?? ShowtimeStatus::Active;

                if ($status === ShowtimeStatus::Active) {
                    if ($movie->status !== MovieStatus::NowPlaying) {
                        $validator->errors()->add(
                            'movie_id',
                            'Hanya film berstatus Now Playing yang boleh dijadwalkan menjadi showtime aktif.',
                        );
                    }

                    $hasCompleteMetadata = trim((string) $movie->synopsis) !== ''
                        && (int) $movie->duration_minutes > 0
                        && trim((string) $movie->poster_path) !== '';

                    if (! $hasCompleteMetadata) {
                        $validator->errors()->add(
                            'movie_id',
                            'Film harus memiliki sinopsis, durasi > 0 menit, dan poster sebelum dijadwalkan.',
                        );
                    }
                } elseif ((int) $movie->duration_minutes <= 0) {
                    $validator->errors()->add(
                        'movie_id',
                        'Durasi film harus lebih dari 0 menit.',
                    );
                }

                $existing = $this->showtimeToUpdate();

                if ($existing instanceof Showtime) {
                    $hasBookings = $existing->bookings()->exists();
                    $hasLockedSeats = $existing->bookingSeats()->where('is_active', 1)->exists();

                    if (($hasBookings || $hasLockedSeats) && $existing->studio_id !== $studio->id) {
                        $validator->errors()->add(
                            'studio_id',
                            'Studio tidak dapat diubah karena jadwal sudah memiliki pemesanan.',
                        );
                    }

                    if ($hasLockedSeats && $existing->movie_id !== $movie->id) {
                        $validator->errors()->add(
                            'movie_id',
                            'Film tidak dapat diubah karena jadwal sudah memiliki kursi terkunci.',
                        );
                    }
                }

                if ($validator->errors()->isNotEmpty()) {
                    return;
                }

                $window = $this->computeScheduleWindow($movie, $studio);

                if ($status !== ShowtimeStatus::Active) {
                    return;
                }

                $bufferMinutes = (int) config('cinema.cleaning_buffer_minutes', 15);

                $hasOverlap = Showtime::query()
                    ->where('studio_id', $studio->id)
                    ->active()
                    ->when($existing instanceof Showtime, fn (Builder $query) => $query->whereKeyNot($existing->id))
                    ->where('starts_at', '<', $window['ends_at'])
                    ->where('ends_at', '>', $window['starts_at'])
                    ->exists();

                if ($hasOverlap) {
                    $validator->errors()->add(
                        'start_time',
                        sprintf(
                            'Jadwal bertumpukan dengan jadwal aktif lain di %s (termasuk jeda pembersihan %d menit).',
                            $studio->name,
                            $bufferMinutes,
                        ),
                    );
                }
            },
        ];
    }

    /**
     * Compute show_date (cinema local) and starts_at / ends_at (UTC) for controller persistence.
     *
     * @return array{show_date: string, starts_at: Carbon, ends_at: Carbon}
     */
    public function resolvedScheduleWindow(): array
    {
        $movie = Movie::query()->findOrFail($this->integer('movie_id'));
        $studio = Studio::query()->with('cinema')->findOrFail($this->integer('studio_id'));

        return $this->computeScheduleWindow($movie, $studio);
    }

    /**
     * @return array{show_date: string, starts_at: Carbon, ends_at: Carbon}
     */
    private function computeScheduleWindow(Movie $movie, Studio $studio): array
    {
        $timezone = $studio->cinema->timezone !== '' ? $studio->cinema->timezone : 'Asia/Jakarta';
        $showDate = (string) $this->input('show_date');
        $startTime = (string) $this->input('start_time');

        $localStart = Carbon::createFromFormat('Y-m-d H:i', "{$showDate} {$startTime}", $timezone);

        if (! $localStart instanceof Carbon) {
            $localStart = Carbon::parse("{$showDate} {$startTime}", $timezone);
        }

        $startsAtUtc = $localStart->copy()->utc();
        $durationMinutes = max(1, (int) $movie->duration_minutes);
        $cleaningBuffer = (int) config('cinema.cleaning_buffer_minutes', 15);
        $endsAtUtc = $startsAtUtc->copy()->addMinutes($durationMinutes + $cleaningBuffer);

        return [
            'show_date' => $localStart->toDateString(),
            'starts_at' => $startsAtUtc,
            'ends_at' => $endsAtUtc,
        ];
    }

    /**
     * @return array<string, string>
     */
    public function messages(): array
    {
        return [
            'movie_id.required' => 'Film wajib dipilih.',
            'movie_id.exists' => 'Film tidak ditemukan.',
            'studio_id.required' => 'Studio wajib dipilih.',
            'studio_id.exists' => 'Studio tidak ditemukan.',
            'show_date.required' => 'Tanggal tayang wajib diisi.',
            'show_date.date_format' => 'Format tanggal tayang harus YYYY-MM-DD.',
            'start_time.required' => 'Jam mulai tayang wajib diisi.',
            'start_time.date_format' => 'Format jam mulai harus HH:MM.',
            'regular_price.required' => 'Harga kursi reguler wajib diisi.',
            'regular_price.min' => 'Harga kursi reguler tidak boleh negatif.',
            'vip_price.required' => 'Harga kursi VIP wajib diisi.',
            'vip_price.min' => 'Harga kursi VIP tidak boleh negatif.',
        ];
    }

    protected function showtimeToUpdate(): ?Showtime
    {
        return null;
    }
}
