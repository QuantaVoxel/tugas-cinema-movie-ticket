<?php

namespace App\Http\Requests\Admin;

use App\Enums\MovieStatus;
use App\Enums\ShowtimeStatus;
use App\Models\Movie;
use App\Models\Studio;
use Illuminate\Contracts\Validation\ValidationRule;
use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Support\Carbon;
use Illuminate\Validation\Rule;
use Illuminate\Validation\Validator;

class BatchShowtimeRequest extends FormRequest
{
    public const MAX_BATCH_DAYS = 60;

    public const MAX_CANDIDATE_SLOTS = 500;

    public function authorize(): bool
    {
        return $this->user()?->isAdmin() ?? false;
    }

    protected function prepareForValidation(): void
    {
        $status = $this->input('status');
        $startTimes = $this->input('start_times');
        $daysOfWeek = $this->input('days_of_week');

        if (is_array($startTimes)) {
            $startTimes = array_values(array_filter(
                array_map(
                    static fn (mixed $value): string => is_string($value) ? trim($value) : '',
                    $startTimes,
                ),
                static fn (string $value): bool => $value !== '',
            ));
        }

        if (is_array($daysOfWeek)) {
            $daysOfWeek = array_values(array_unique(array_map(
                static fn (mixed $value): int => (int) $value,
                array_filter($daysOfWeek, static fn (mixed $value): bool => is_numeric($value)),
            )));
        }

        $this->merge([
            'start_date' => is_string($this->input('start_date')) ? trim((string) $this->input('start_date')) : $this->input('start_date'),
            'end_date' => is_string($this->input('end_date')) ? trim((string) $this->input('end_date')) : $this->input('end_date'),
            'range_start_time' => is_string($this->input('range_start_time')) ? trim((string) $this->input('range_start_time')) : $this->input('range_start_time'),
            'range_end_time' => is_string($this->input('range_end_time')) ? trim((string) $this->input('range_end_time')) : $this->input('range_end_time'),
            'extra_gap_minutes' => $this->filled('extra_gap_minutes') ? $this->input('extra_gap_minutes') : 0,
            'start_times' => $startTimes,
            'days_of_week' => $daysOfWeek,
            'status' => is_string($status) && trim($status) !== '' ? trim($status) : ShowtimeStatus::Active->value,
            'skip_conflicts' => $this->boolean('skip_conflicts'),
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
            'start_date' => ['required', 'date_format:Y-m-d'],
            'end_date' => ['required', 'date_format:Y-m-d', 'after_or_equal:start_date'],
            'days_of_week' => ['nullable', 'array', 'min:1'],
            'days_of_week.*' => ['integer', 'between:0,6'],
            'time_mode' => ['required', Rule::in(['auto_range', 'manual_times'])],
            'range_start_time' => ['required_if:time_mode,auto_range', 'nullable', 'date_format:H:i'],
            'range_end_time' => ['required_if:time_mode,auto_range', 'nullable', 'date_format:H:i'],
            'extra_gap_minutes' => ['nullable', 'integer', 'min:0', 'max:240'],
            'start_times' => ['required_if:time_mode,manual_times', 'nullable', 'array', 'min:1', 'max:24'],
            'start_times.*' => ['required', 'date_format:H:i'],
            'regular_price' => ['required', 'integer', 'min:0'],
            'vip_price' => ['required', 'integer', 'min:0'],
            'status' => ['required', Rule::enum(ShowtimeStatus::class)],
            'skip_conflicts' => ['sometimes', 'boolean'],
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

                    if (! $movie->isSchedulable()) {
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

                $startDate = Carbon::createFromFormat('Y-m-d', (string) $this->input('start_date'));
                $endDate = Carbon::createFromFormat('Y-m-d', (string) $this->input('end_date'));

                if ($startDate instanceof Carbon && $endDate instanceof Carbon) {
                    if ($startDate->diffInDays($endDate) > self::MAX_BATCH_DAYS) {
                        $validator->errors()->add(
                            'end_date',
                            sprintf('Rentang tanggal batch maksimal %d hari.', self::MAX_BATCH_DAYS),
                        );
                    } else {
                        $daysOfWeek = $this->input('days_of_week');
                        $allowedDays = is_array($daysOfWeek) && $daysOfWeek !== []
                            ? array_map('intval', $daysOfWeek)
                            : [0, 1, 2, 3, 4, 5, 6];

                        $matchingDates = 0;
                        $cursor = $startDate->copy();

                        while ($cursor->lte($endDate)) {
                            if (in_array($cursor->dayOfWeek, $allowedDays, true)) {
                                $matchingDates++;
                            }
                            $cursor->addDay();
                        }

                        if ($matchingDates === 0) {
                            $validator->errors()->add(
                                'days_of_week',
                                'Tidak ada tanggal yang cocok dengan pilihan hari pada rentang tanggal tersebut.',
                            );
                        }
                    }
                }

                if ($this->input('time_mode') === 'auto_range') {
                    $rangeStart = (string) $this->input('range_start_time');
                    $rangeEnd = (string) $this->input('range_end_time');

                    if ($this->timeToMinutes($rangeEnd) < $this->timeToMinutes($rangeStart)) {
                        $validator->errors()->add(
                            'range_end_time',
                            'Batas jam akhir harus sama atau lebih besar dari jam mulai pertama.',
                        );
                    }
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
            'movie_id.required' => 'Film wajib dipilih.',
            'movie_id.exists' => 'Film tidak ditemukan.',
            'studio_id.required' => 'Studio wajib dipilih.',
            'studio_id.exists' => 'Studio tidak ditemukan.',
            'start_date.required' => 'Tanggal mulai wajib diisi.',
            'start_date.date_format' => 'Format tanggal mulai harus YYYY-MM-DD.',
            'end_date.required' => 'Tanggal selesai wajib diisi.',
            'end_date.date_format' => 'Format tanggal selesai harus YYYY-MM-DD.',
            'end_date.after_or_equal' => 'Tanggal selesai tidak boleh lebih awal dari tanggal mulai.',
            'days_of_week.min' => 'Pilih minimal 1 hari tayang.',
            'time_mode.required' => 'Mode pengaturan jam wajib dipilih.',
            'range_start_time.required_if' => 'Jam mulai pertama wajib diisi pada mode rentang jam.',
            'range_start_time.date_format' => 'Format jam mulai pertama harus HH:MM.',
            'range_end_time.required_if' => 'Batas jam akhir wajib diisi pada mode rentang jam.',
            'range_end_time.date_format' => 'Format batas jam akhir harus HH:MM.',
            'extra_gap_minutes.min' => 'Jeda tambahan tidak boleh negatif.',
            'extra_gap_minutes.max' => 'Jeda tambahan maksimal 240 menit.',
            'start_times.required_if' => 'Tambahkan minimal 1 jam tayang pada mode jam manual.',
            'start_times.min' => 'Tambahkan minimal 1 jam tayang pada mode jam manual.',
            'start_times.*.date_format' => 'Setiap jam tayang manual harus berformat HH:MM.',
            'regular_price.required' => 'Harga kursi reguler wajib diisi.',
            'regular_price.min' => 'Harga kursi reguler tidak boleh negatif.',
            'vip_price.required' => 'Harga kursi VIP wajib diisi.',
            'vip_price.min' => 'Harga kursi VIP tidak boleh negatif.',
        ];
    }

    private function timeToMinutes(string $time): int
    {
        [$hours, $minutes] = explode(':', $time);

        return ((int) $hours * 60) + (int) $minutes;
    }
}
