<?php

namespace App\Actions\Admin;

use App\Enums\ShowtimeStatus;
use App\Http\Requests\Admin\BatchShowtimeRequest;
use App\Models\Movie;
use App\Models\Showtime;
use App\Models\Studio;
use Illuminate\Support\Carbon;
use Illuminate\Validation\ValidationException;

class BuildShowtimeBatchPreviewAction
{
    /**
     * Build a server-authoritative batch schedule plan with timezone conversion,
     * cleaning buffer calculation, and intra-batch + database conflict detection.
     *
     * @param  array<string, mixed>  $validated
     * @return array{
     *     summary: array{total: int, valid_count: int, conflict_count: int, past_count: int},
     *     cinema_timezone: string,
     *     cleaning_buffer_minutes: int,
     *     duration_minutes: int,
     *     slots: array<int, array{
     *         show_date: string,
     *         start_time: string,
     *         end_time: string,
     *         movie_end_time: string,
     *         starts_at: Carbon,
     *         ends_at: Carbon,
     *         status_check: 'valid'|'conflict'|'past',
     *         reason: string|null,
     *         conflicting_movie_title: string|null,
     *         conflicting_time_range: string|null,
     *     }>
     * }
     */
    public function buildPlan(Movie $movie, Studio $studio, array $validated): array
    {
        $timezone = $studio->cinema->timezone !== '' ? $studio->cinema->timezone : 'Asia/Jakarta';
        $cleaningBuffer = (int) config('cinema.cleaning_buffer_minutes', 15);
        $durationMinutes = max(1, (int) $movie->duration_minutes);
        $status = ShowtimeStatus::tryFrom((string) ($validated['status'] ?? ShowtimeStatus::Active->value))
            ?? ShowtimeStatus::Active;

        $dates = $this->resolveTargetDates(
            (string) $validated['start_date'],
            (string) $validated['end_date'],
            is_array($validated['days_of_week'] ?? null) ? $validated['days_of_week'] : null,
            $timezone,
        );

        $timeMode = (string) $validated['time_mode'];
        $startTimes = $timeMode === 'auto_range'
            ? $this->generateAutoRangeTimes(
                (string) $validated['range_start_time'],
                (string) $validated['range_end_time'],
                $durationMinutes + $cleaningBuffer + (int) ($validated['extra_gap_minutes'] ?? 0),
            )
            : $this->normalizeManualTimes(
                is_array($validated['start_times'] ?? null) ? $validated['start_times'] : [],
            );

        if ((count($dates) * count($startTimes)) > BatchShowtimeRequest::MAX_CANDIDATE_SLOTS) {
            throw ValidationException::withMessages([
                'end_date' => sprintf(
                    'Total kandidat jadwal (%d) melebihi batas maksimal %d slot per batch. Perpendek rentang tanggal atau kurangi slot jam.',
                    count($dates) * count($startTimes),
                    BatchShowtimeRequest::MAX_CANDIDATE_SLOTS,
                ),
            ]);
        }

        /** @var array<int, array{show_date: string, start_time: string, end_time: string, movie_end_time: string, local_start: Carbon, starts_at: Carbon, ends_at: Carbon}> $candidates */
        $candidates = [];

        foreach ($dates as $dateString) {
            foreach ($startTimes as $timeString) {
                $localStart = Carbon::createFromFormat('Y-m-d H:i', "{$dateString} {$timeString}", $timezone)
                    ?: Carbon::parse("{$dateString} {$timeString}", $timezone);
                $localMovieEnd = $localStart->copy()->addMinutes($durationMinutes);
                $localBufferEnd = $localStart->copy()->addMinutes($durationMinutes + $cleaningBuffer);

                $startsAtUtc = $localStart->copy()->utc();
                $endsAtUtc = $localBufferEnd->copy()->utc();

                $candidates[] = [
                    'show_date' => $localStart->toDateString(),
                    'start_time' => $localStart->format('H:i'),
                    'end_time' => $localBufferEnd->format('H:i'),
                    'movie_end_time' => $localMovieEnd->format('H:i'),
                    'local_start' => $localStart,
                    'starts_at' => $startsAtUtc,
                    'ends_at' => $endsAtUtc,
                ];
            }
        }

        if ($candidates === []) {
            return [
                'summary' => [
                    'total' => 0,
                    'valid_count' => 0,
                    'conflict_count' => 0,
                    'past_count' => 0,
                ],
                'cinema_timezone' => $timezone,
                'cleaning_buffer_minutes' => $cleaningBuffer,
                'duration_minutes' => $durationMinutes,
                'slots' => [],
            ];
        }

        $minStartUtc = $candidates[0]['starts_at'];
        $maxEndUtc = $candidates[0]['ends_at'];

        foreach ($candidates as $candidate) {
            if ($candidate['starts_at']->lt($minStartUtc)) {
                $minStartUtc = $candidate['starts_at'];
            }
            if ($candidate['ends_at']->gt($maxEndUtc)) {
                $maxEndUtc = $candidate['ends_at'];
            }
        }

        $existingShowtimes = $status === ShowtimeStatus::Active
            ? Showtime::query()
                ->with('movie:id,title')
                ->where('studio_id', $studio->id)
                ->active()
                ->where('starts_at', '<', $maxEndUtc)
                ->where('ends_at', '>', $minStartUtc)
                ->orderBy('starts_at')
                ->get()
            : collect();

        $nowInCinemaTz = Carbon::now($timezone);

        /** @var array<int, array{starts_at: Carbon, ends_at: Carbon, start_time: string, end_time: string}> $acceptedBatchWindows */
        $acceptedBatchWindows = [];

        $slots = [];
        $validCount = 0;
        $conflictCount = 0;
        $pastCount = 0;

        foreach ($candidates as $candidate) {
            $statusCheck = 'valid';
            $reason = null;
            $conflictingMovieTitle = null;
            $conflictingTimeRange = null;

            if ($candidate['local_start']->lt($nowInCinemaTz)) {
                $statusCheck = 'past';
                $reason = sprintf('Waktu mulai sudah lewat (%s).', $timezone);
                $pastCount++;
            } elseif ($status === ShowtimeStatus::Active) {
                $dbConflict = $existingShowtimes->first(
                    static fn (Showtime $existing): bool => $existing->starts_at->lt($candidate['ends_at'])
                        && $existing->ends_at->gt($candidate['starts_at']),
                );

                if ($dbConflict instanceof Showtime) {
                    $statusCheck = 'conflict';
                    $conflictingMovieTitle = $dbConflict->movie->title;
                    $conflictStartLocal = $dbConflict->starts_at->copy()->setTimezone($timezone)->format('H:i');
                    $conflictEndLocal = $dbConflict->ends_at->copy()->setTimezone($timezone)->format('H:i');
                    $conflictingTimeRange = "{$conflictStartLocal} – {$conflictEndLocal}";
                    $reason = sprintf(
                        'Bentrok dengan "%s" (%s, termasuk jeda %d mnt).',
                        $conflictingMovieTitle,
                        $conflictingTimeRange,
                        $cleaningBuffer,
                    );
                    $conflictCount++;
                } else {
                    $batchConflict = null;

                    foreach ($acceptedBatchWindows as $accepted) {
                        if ($accepted['starts_at']->lt($candidate['ends_at']) && $accepted['ends_at']->gt($candidate['starts_at'])) {
                            $batchConflict = $accepted;
                            break;
                        }
                    }

                    if ($batchConflict !== null) {
                        $statusCheck = 'conflict';
                        $conflictingMovieTitle = $movie->title;
                        $conflictingTimeRange = "{$batchConflict['start_time']} – {$batchConflict['end_time']}";
                        $reason = sprintf(
                            'Bentrok dengan slot lain pada batch ini (%s, termasuk jeda %d mnt).',
                            $conflictingTimeRange,
                            $cleaningBuffer,
                        );
                        $conflictCount++;
                    }
                }
            }

            if ($statusCheck === 'valid') {
                $validCount++;
                if ($status === ShowtimeStatus::Active) {
                    $acceptedBatchWindows[] = [
                        'starts_at' => $candidate['starts_at'],
                        'ends_at' => $candidate['ends_at'],
                        'start_time' => $candidate['start_time'],
                        'end_time' => $candidate['end_time'],
                    ];
                }
            }

            $slots[] = [
                'show_date' => $candidate['show_date'],
                'start_time' => $candidate['start_time'],
                'end_time' => $candidate['end_time'],
                'movie_end_time' => $candidate['movie_end_time'],
                'starts_at' => $candidate['starts_at'],
                'ends_at' => $candidate['ends_at'],
                'status_check' => $statusCheck,
                'reason' => $reason,
                'conflicting_movie_title' => $conflictingMovieTitle,
                'conflicting_time_range' => $conflictingTimeRange,
            ];
        }

        return [
            'summary' => [
                'total' => count($slots),
                'valid_count' => $validCount,
                'conflict_count' => $conflictCount,
                'past_count' => $pastCount,
            ],
            'cinema_timezone' => $timezone,
            'cleaning_buffer_minutes' => $cleaningBuffer,
            'duration_minutes' => $durationMinutes,
            'slots' => $slots,
        ];
    }

    /**
     * Build a JSON-serializable preview payload for HTTP responses.
     *
     * @param  array<string, mixed>  $validated
     * @return array{
     *     summary: array{total: int, valid_count: int, conflict_count: int, past_count: int},
     *     cinema_timezone: string,
     *     cleaning_buffer_minutes: int,
     *     duration_minutes: int,
     *     slots: array<int, array{
     *         show_date: string,
     *         start_time: string,
     *         end_time: string,
     *         movie_end_time: string,
     *         status_check: 'valid'|'conflict'|'past',
     *         reason: string|null,
     *         conflicting_movie_title: string|null,
     *         conflicting_time_range: string|null,
     *     }>
     * }
     */
    public function handle(Movie $movie, Studio $studio, array $validated): array
    {
        $plan = $this->buildPlan($movie, $studio, $validated);

        return [
            'summary' => $plan['summary'],
            'cinema_timezone' => $plan['cinema_timezone'],
            'cleaning_buffer_minutes' => $plan['cleaning_buffer_minutes'],
            'duration_minutes' => $plan['duration_minutes'],
            'slots' => array_map(
                static fn (array $slot): array => [
                    'show_date' => $slot['show_date'],
                    'start_time' => $slot['start_time'],
                    'end_time' => $slot['end_time'],
                    'movie_end_time' => $slot['movie_end_time'],
                    'status_check' => $slot['status_check'],
                    'reason' => $slot['reason'],
                    'conflicting_movie_title' => $slot['conflicting_movie_title'],
                    'conflicting_time_range' => $slot['conflicting_time_range'],
                ],
                $plan['slots'],
            ),
        ];
    }

    /**
     * @param  array<int, mixed>|null  $daysOfWeek
     * @return array<int, string>
     */
    private function resolveTargetDates(
        string $startDateString,
        string $endDateString,
        ?array $daysOfWeek,
        string $timezone,
    ): array {
        $allowedDays = $daysOfWeek !== null && $daysOfWeek !== []
            ? array_map('intval', $daysOfWeek)
            : [0, 1, 2, 3, 4, 5, 6];

        $cursor = Carbon::createFromFormat('Y-m-d', $startDateString, $timezone)?->startOfDay()
            ?? Carbon::parse($startDateString, $timezone)->startOfDay();
        $endDate = Carbon::createFromFormat('Y-m-d', $endDateString, $timezone)?->startOfDay()
            ?? Carbon::parse($endDateString, $timezone)->startOfDay();

        $dates = [];

        while ($cursor->lte($endDate)) {
            if (in_array($cursor->dayOfWeek, $allowedDays, true)) {
                $dates[] = $cursor->toDateString();
            }

            $cursor->addDay();
        }

        return $dates;
    }

    /**
     * @return array<int, string>
     */
    private function generateAutoRangeTimes(string $rangeStartTime, string $rangeEndTime, int $stepMinutes): array
    {
        $safeStep = max(15, $stepMinutes);
        $startMinutes = $this->timeToMinutes($rangeStartTime);
        $endMinutes = $this->timeToMinutes($rangeEndTime);

        $times = [];

        for ($cursor = $startMinutes; $cursor <= $endMinutes && $cursor < 1440; $cursor += $safeStep) {
            $times[] = sprintf('%02d:%02d', intdiv($cursor, 60), $cursor % 60);
        }

        return $times;
    }

    /**
     * @param  array<int, mixed>  $startTimes
     * @return array<int, string>
     */
    private function normalizeManualTimes(array $startTimes): array
    {
        $normalized = [];

        foreach ($startTimes as $time) {
            if (is_string($time) && preg_match('/^\d{2}:\d{2}$/', $time) === 1) {
                $normalized[] = $time;
            }
        }

        $unique = array_values(array_unique($normalized));
        sort($unique);

        return $unique;
    }

    private function timeToMinutes(string $time): int
    {
        [$hours, $minutes] = explode(':', $time);

        return ((int) $hours * 60) + (int) $minutes;
    }
}
