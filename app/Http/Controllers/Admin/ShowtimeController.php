<?php

namespace App\Http\Controllers\Admin;

use App\Actions\Admin\BuildShowtimeBatchPreviewAction;
use App\Actions\Admin\StoreShowtimeBatchAction;
use App\Enums\BookingStatus;
use App\Enums\SeatLockStatus;
use App\Enums\ShowtimeStatus;
use App\Http\Controllers\Controller;
use App\Http\Requests\Admin\BatchShowtimeRequest;
use App\Http\Requests\Admin\StoreShowtimeRequest;
use App\Http\Requests\Admin\UpdateShowtimeRequest;
use App\Models\Booking;
use App\Models\Cinema;
use App\Models\Movie;
use App\Models\Showtime;
use App\Models\Studio;
use Illuminate\Database\Eloquent\Builder;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Carbon;
use Illuminate\Support\Facades\DB;
use Illuminate\Validation\ValidationException;
use Inertia\Inertia;
use Inertia\Response;
use Throwable;

class ShowtimeController extends Controller
{
    public function index(Request $request): Response
    {
        $cinemaId = $request->filled('cinema_id') && is_numeric($request->query('cinema_id'))
            ? $request->integer('cinema_id')
            : null;
        $movieId = $request->filled('movie_id') && is_numeric($request->query('movie_id'))
            ? $request->integer('movie_id')
            : null;
        $showDate = is_string($request->query('show_date')) && trim($request->query('show_date')) !== ''
            ? trim($request->query('show_date'))
            : null;
        $statusFilter = is_string($request->query('status')) && trim($request->query('status')) !== ''
            ? trim($request->query('status'))
            : null;

        $cleaningBufferMinutes = (int) config('cinema.cleaning_buffer_minutes', 15);

        $baseQuery = Showtime::query()
            ->with([
                'movie:id,title,duration_minutes,status,poster_path,trailer_thumbnail_url,trailer_youtube_id',
                'studio:id,cinema_id,name,total_seats',
                'studio.cinema:id,name,city,timezone',
            ])
            ->withCount('bookings')
            ->withCount([
                'bookingSeats as locked_seats_count' => fn (Builder $query) => $query
                    ->where('is_active', 1)
                    ->whereIn('lock_status', [
                        SeatLockStatus::Reserved->value,
                        SeatLockStatus::Buyout->value,
                    ]),
            ])
            ->when($cinemaId !== null, fn (Builder $query) => $query->whereHas('studio', fn (Builder $studioQuery) => $studioQuery->where('cinema_id', $cinemaId)))
            ->when($movieId !== null, fn (Builder $query) => $query->where('movie_id', $movieId))
            ->when($statusFilter !== null, fn (Builder $query) => $query->where('status', $statusFilter));

        $showtimes = (clone $baseQuery)
            ->when($showDate !== null, fn (Builder $query) => $query->whereDate('show_date', $showDate))
            ->orderByDesc('show_date')
            ->orderBy('starts_at')
            ->paginate(15)
            ->withQueryString()
            ->through(fn (Showtime $showtime): array => $this->serializeShowtime($showtime));

        [$calendarMonth, $calendarRangeStart, $calendarRangeEnd] = $this->resolveCalendarWindow($request, $showDate);

        $calendarShowtimes = (clone $baseQuery)
            ->whereDate('show_date', '>=', $calendarRangeStart)
            ->whereDate('show_date', '<=', $calendarRangeEnd)
            ->orderBy('show_date')
            ->orderBy('starts_at')
            ->get()
            ->map(fn (Showtime $showtime): array => $this->serializeShowtime($showtime))
            ->values()
            ->all();

        $cinemas = Cinema::query()
            ->with(['studios' => fn ($query) => $query->orderBy('name')])
            ->orderBy('name')
            ->get()
            ->map(fn (Cinema $cinema): array => [
                'id' => $cinema->id,
                'name' => $cinema->name,
                'city' => $cinema->city,
                'timezone' => $cinema->timezone,
                'is_active' => $cinema->is_active,
                'studios' => $cinema->studios->map(fn (Studio $studio): array => [
                    'id' => $studio->id,
                    'cinema_id' => $studio->cinema_id,
                    'name' => $studio->name,
                    'total_seats' => $studio->total_seats,
                    'is_active' => $studio->is_active,
                ])->values()->all(),
            ])
            ->values()
            ->all();

        $movies = Movie::query()
            ->orderBy('title')
            ->get()
            ->map(function (Movie $movie): array {
                $hasSynopsis = trim((string) $movie->synopsis) !== '';
                $hasPoster = $movie->hasPosterSource();

                return [
                    'id' => $movie->id,
                    'title' => $movie->title,
                    'status' => $movie->status->value,
                    'duration_minutes' => $movie->duration_minutes,
                    'poster_url' => $movie->poster_url,
                    'has_synopsis' => $hasSynopsis,
                    'has_poster' => $hasPoster,
                    'is_schedulable' => $movie->isSchedulable(),
                ];
            })
            ->values()
            ->all();

        $pendingVerificationsCount = Booking::query()
            ->where('status', BookingStatus::WaitingVerification)
            ->count();

        return Inertia::render('admin/showtimes/Index', [
            'showtimes' => $showtimes,
            'calendarShowtimes' => $calendarShowtimes,
            'calendarMonth' => $calendarMonth,
            'calendarRange' => [
                'start' => $calendarRangeStart,
                'end' => $calendarRangeEnd,
            ],
            'cinemas' => $cinemas,
            'movies' => $movies,
            'filters' => [
                'cinema_id' => $cinemaId !== null ? (string) $cinemaId : '',
                'movie_id' => $movieId !== null ? (string) $movieId : '',
                'show_date' => $showDate ?? '',
                'status' => $statusFilter ?? '',
            ],
            'cleaningBufferMinutes' => $cleaningBufferMinutes,
            'pendingVerificationsCount' => $pendingVerificationsCount,
        ]);
    }

    public function previewBatch(
        BatchShowtimeRequest $request,
        BuildShowtimeBatchPreviewAction $previewAction,
    ): JsonResponse {
        $validated = $request->validated();
        $movie = Movie::query()->findOrFail((int) $validated['movie_id']);
        $studio = Studio::query()->with('cinema')->findOrFail((int) $validated['studio_id']);

        return response()->json($previewAction->handle($movie, $studio, $validated));
    }

    public function storeBatch(
        BatchShowtimeRequest $request,
        StoreShowtimeBatchAction $storeBatchAction,
    ): RedirectResponse {
        $result = $storeBatchAction->handle($request->validated());

        $message = $result['skipped_count'] > 0
            ? sprintf(
                '%d jadwal tayang batch berhasil dibuat (%d slot bentrok/lewat dilewati).',
                $result['created_count'],
                $result['skipped_count'],
            )
            : sprintf('%d jadwal tayang batch berhasil dibuat.', $result['created_count']);

        return back()->with('success', $message);
    }

    public function store(StoreShowtimeRequest $request): RedirectResponse
    {
        $validated = $request->validated();
        $window = $request->resolvedScheduleWindow();
        $status = ShowtimeStatus::from((string) $validated['status']);

        DB::transaction(function () use ($validated, $window, $status): void {
            $studio = Studio::query()->whereKey((int) $validated['studio_id'])->lockForUpdate()->firstOrFail();

            if ($status === ShowtimeStatus::Active) {
                $this->assertNoStudioOverlap($studio, $window['starts_at'], $window['ends_at']);
            }

            Showtime::query()->create([
                'movie_id' => (int) $validated['movie_id'],
                'studio_id' => $studio->id,
                'show_date' => $window['show_date'],
                'starts_at' => $window['starts_at'],
                'ends_at' => $window['ends_at'],
                'regular_price' => (int) $validated['regular_price'],
                'vip_price' => (int) $validated['vip_price'],
                'status' => $status,
            ]);
        });

        return back()->with('success', 'Jadwal tayang berhasil ditambahkan.');
    }

    public function update(UpdateShowtimeRequest $request, Showtime $showtime): RedirectResponse
    {
        $validated = $request->validated();
        $window = $request->resolvedScheduleWindow();
        $status = ShowtimeStatus::from((string) $validated['status']);

        DB::transaction(function () use ($showtime, $validated, $window, $status): void {
            $studio = Studio::query()->whereKey((int) $validated['studio_id'])->lockForUpdate()->firstOrFail();

            if ($status === ShowtimeStatus::Active) {
                $this->assertNoStudioOverlap($studio, $window['starts_at'], $window['ends_at'], $showtime->id);
            }

            $showtime->update([
                'movie_id' => (int) $validated['movie_id'],
                'studio_id' => $studio->id,
                'show_date' => $window['show_date'],
                'starts_at' => $window['starts_at'],
                'ends_at' => $window['ends_at'],
                'regular_price' => (int) $validated['regular_price'],
                'vip_price' => (int) $validated['vip_price'],
                'status' => $status,
            ]);
        });

        return back()->with('success', 'Jadwal tayang berhasil diperbarui.');
    }

    public function destroy(Showtime $showtime): RedirectResponse
    {
        $hasLockedSeats = $showtime->bookingSeats()
            ->where('is_active', 1)
            ->whereIn('lock_status', [
                SeatLockStatus::Reserved->value,
                SeatLockStatus::Buyout->value,
            ])
            ->exists();

        if ($hasLockedSeats) {
            $message = 'Jadwal tayang tidak dapat dihapus permanen karena memiliki kursi berstatus reserved atau buyout.';

            return back()
                ->with('error', $message)
                ->withErrors(['showtime' => $message]);
        }

        if ($showtime->bookings()->exists()) {
            $message = 'Jadwal tayang memiliki riwayat pemesanan sehingga tidak dapat dihapus permanen; silakan ubah status menjadi dibatalkan.';

            return back()
                ->with('error', $message)
                ->withErrors(['showtime' => $message]);
        }

        $showtime->delete();

        return back()->with('success', 'Jadwal tayang berhasil dihapus.');
    }

    private function assertNoStudioOverlap(
        Studio $studio,
        Carbon $startsAt,
        Carbon $endsAt,
        ?int $ignoreShowtimeId = null,
    ): void {
        $hasOverlap = Showtime::query()
            ->where('studio_id', $studio->id)
            ->active()
            ->when($ignoreShowtimeId !== null, fn (Builder $query) => $query->whereKeyNot($ignoreShowtimeId))
            ->where('starts_at', '<', $endsAt)
            ->where('ends_at', '>', $startsAt)
            ->exists();

        if ($hasOverlap) {
            $bufferMinutes = (int) config('cinema.cleaning_buffer_minutes', 15);

            throw ValidationException::withMessages([
                'start_time' => sprintf(
                    'Jadwal bertumpukan dengan jadwal aktif lain di %s (termasuk jeda pembersihan %d menit).',
                    $studio->name,
                    $bufferMinutes,
                ),
            ]);
        }
    }

    /**
     * @return array<string, mixed>
     */
    private function serializeShowtime(Showtime $showtime): array
    {
        $timezone = $showtime->studio->cinema->timezone ?: 'Asia/Jakarta';
        $localStart = $showtime->starts_at->copy()->setTimezone($timezone);
        $localEnd = $showtime->ends_at->copy()->setTimezone($timezone);
        $lockedSeatsCount = (int) ($showtime->getAttribute('locked_seats_count') ?? 0);
        $bookingsCount = (int) ($showtime->getAttribute('bookings_count') ?? 0);

        return [
            'id' => $showtime->id,
            'movie_id' => $showtime->movie_id,
            'studio_id' => $showtime->studio_id,
            'show_date' => $showtime->show_date->toDateString(),
            'starts_at' => $showtime->starts_at->copy()->utc()->toIso8601String(),
            'ends_at' => $showtime->ends_at->copy()->utc()->toIso8601String(),
            'start_time_local' => $localStart->format('H:i'),
            'end_time_local' => $localEnd->format('H:i'),
            'cinema_timezone' => $timezone,
            'regular_price' => $showtime->regular_price,
            'vip_price' => $showtime->vip_price,
            'status' => $showtime->status->value,
            'locked_seats_count' => $lockedSeatsCount,
            'bookings_count' => $bookingsCount,
            'can_delete' => $lockedSeatsCount === 0 && $bookingsCount === 0,
            'movie' => [
                'id' => $showtime->movie->id,
                'title' => $showtime->movie->title,
                'duration_minutes' => $showtime->movie->duration_minutes,
                'status' => $showtime->movie->status->value,
                'poster_url' => $showtime->movie->poster_url,
            ],
            'studio' => [
                'id' => $showtime->studio->id,
                'cinema_id' => $showtime->studio->cinema_id,
                'name' => $showtime->studio->name,
                'total_seats' => $showtime->studio->total_seats,
                'cinema' => [
                    'id' => $showtime->studio->cinema->id,
                    'name' => $showtime->studio->cinema->name,
                    'city' => $showtime->studio->cinema->city,
                    'timezone' => $timezone,
                ],
            ],
        ];
    }

    /**
     * @return array{0: string, 1: string, 2: string}
     */
    private function resolveCalendarWindow(Request $request, ?string $showDate): array
    {
        $requestedMonth = is_string($request->query('calendar_month'))
            ? trim((string) $request->query('calendar_month'))
            : '';

        if (preg_match('/^\d{4}-\d{2}$/', $requestedMonth) === 1) {
            try {
                $monthDate = Carbon::createFromFormat('Y-m-d', "{$requestedMonth}-01");
            } catch (Throwable) {
                $monthDate = null;
            }
        } else {
            $monthDate = null;
        }

        if (! $monthDate instanceof Carbon && $showDate !== null) {
            try {
                $monthDate = Carbon::createFromFormat('Y-m-d', $showDate)?->startOfMonth();
            } catch (Throwable) {
                $monthDate = null;
            }
        }

        if (! $monthDate instanceof Carbon) {
            $monthDate = Carbon::now('Asia/Jakarta')->startOfMonth();
        }

        $calendarMonth = $monthDate->format('Y-m');
        $rangeStart = $monthDate->copy()->startOfMonth()->startOfWeek(Carbon::MONDAY)->toDateString();
        $rangeEnd = $monthDate->copy()->endOfMonth()->endOfWeek(Carbon::SUNDAY)->toDateString();

        $customStart = is_string($request->query('calendar_start')) ? trim((string) $request->query('calendar_start')) : '';
        $customEnd = is_string($request->query('calendar_end')) ? trim((string) $request->query('calendar_end')) : '';

        if (preg_match('/^\d{4}-\d{2}-\d{2}$/', $customStart) === 1 && preg_match('/^\d{4}-\d{2}-\d{2}$/', $customEnd) === 1) {
            try {
                $parsedStart = Carbon::createFromFormat('Y-m-d', $customStart);
                $parsedEnd = Carbon::createFromFormat('Y-m-d', $customEnd);

                if (
                    $parsedStart instanceof Carbon
                    && $parsedEnd instanceof Carbon
                    && $parsedStart->lte($parsedEnd)
                    && $parsedStart->diffInDays($parsedEnd) <= 62
                ) {
                    $rangeStart = $parsedStart->toDateString();
                    $rangeEnd = $parsedEnd->toDateString();
                }
            } catch (Throwable) {
                // Keep month-based window on parse failure.
            }
        }

        return [$calendarMonth, $rangeStart, $rangeEnd];
    }
}
