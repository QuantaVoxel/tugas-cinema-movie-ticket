<?php

namespace App\Actions\Booking;

use App\Enums\BookingStatus;
use App\Enums\SeatLockStatus;
use App\Enums\SeatType;
use App\Enums\ShowtimeStatus;
use App\Exceptions\SeatUnavailableException;
use App\Models\Booking;
use App\Models\BookingSeat;
use App\Models\Seat;
use App\Models\Showtime;
use App\Models\User;
use App\Services\BookingCodeGenerator;
use Illuminate\Database\QueryException;
use Illuminate\Database\UniqueConstraintViolationException;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Log;
use Illuminate\Validation\ValidationException;

class CreateBookingAction
{
    public function __construct(
        private readonly BookingCodeGenerator $codeGenerator,
    ) {}

    /**
     * @param  array<int, int|string>  $seatIds
     */
    public function handle(User $user, int $showtimeId, array $seatIds): Booking
    {
        $normalizedSeatIds = array_values(array_unique(array_map(
            static fn (int|string $id): int => (int) $id,
            $seatIds,
        )));

        $maxSeats = max(1, (int) config('cinema.max_seats_per_booking', 6));

        if ($normalizedSeatIds === []) {
            throw ValidationException::withMessages([
                'seat_ids' => 'Pilih minimal 1 kursi sebelum melakukan checkout.',
            ]);
        }

        if (count($normalizedSeatIds) > $maxSeats) {
            throw ValidationException::withMessages([
                'seat_ids' => "Maksimal {$maxSeats} kursi dalam satu pesanan.",
            ]);
        }

        $booking = DB::transaction(function () use ($user, $showtimeId, $normalizedSeatIds): Booking {
            $showtime = Showtime::query()
                ->whereKey($showtimeId)
                ->lockForUpdate()
                ->firstOrFail();

            if ($showtime->status !== ShowtimeStatus::Active) {
                throw ValidationException::withMessages([
                    'showtime_id' => 'Jadwal tayang tidak aktif atau telah dibatalkan.',
                ]);
            }

            if (! $showtime->starts_at->greaterThan(now())) {
                throw ValidationException::withMessages([
                    'showtime_id' => 'Jadwal tayang sudah dimulai atau telah lewat.',
                ]);
            }

            $seats = Seat::query()
                ->where('studio_id', $showtime->studio_id)
                ->whereIn('id', $normalizedSeatIds)
                ->orderBy('row_order')
                ->orderBy('display_order')
                ->get();

            if ($seats->count() !== count($normalizedSeatIds)) {
                throw ValidationException::withMessages([
                    'seat_ids' => 'Satu atau lebih kursi tidak valid untuk studio jadwal tayang ini.',
                ]);
            }

            /** @var array<int, string> $conflictingSeatCodes */
            $conflictingSeatCodes = BookingSeat::query()
                ->where('showtime_id', $showtime->id)
                ->whereIn('seat_id', $normalizedSeatIds)
                ->where('is_active', 1)
                ->orderBy('seat_code')
                ->pluck('seat_code')
                ->values()
                ->all();

            if ($conflictingSeatCodes !== []) {
                Log::channel('stack')->warning('Booking seat conflict detected', [
                    'user_id' => $user->id,
                    'showtime_id' => $showtime->id,
                    'requested_seat_ids' => $normalizedSeatIds,
                    'conflicting_seat_codes' => $conflictingSeatCodes,
                ]);

                throw new SeatUnavailableException($conflictingSeatCodes, $showtime->id);
            }

            $seatSnapshots = [];
            $totalAmount = 0;

            foreach ($seats as $seat) {
                $unitPrice = $seat->seat_type === SeatType::Vip
                    ? $showtime->vip_price
                    : $showtime->regular_price;

                $totalAmount += $unitPrice;
                $seatSnapshots[] = [
                    'seat' => $seat,
                    'unit_price' => $unitPrice,
                ];
            }

            $holdMinutes = max(1, (int) config('cinema.booking_hold_minutes', 15));
            $expiresAt = now()->addMinutes($holdMinutes);

            $booking = Booking::query()->create([
                'booking_code' => $this->codeGenerator->generateBookingCode(),
                'user_id' => $user->id,
                'showtime_id' => $showtime->id,
                'seat_count' => count($seatSnapshots),
                'total_amount' => $totalAmount,
                'currency' => (string) config('cinema.currency.code', 'IDR'),
                'status' => BookingStatus::PendingPayment,
                'expires_at' => $expiresAt,
            ]);

            try {
                foreach ($seatSnapshots as $snapshot) {
                    /** @var Seat $seat */
                    $seat = $snapshot['seat'];

                    BookingSeat::query()->create([
                        'booking_id' => $booking->id,
                        'showtime_id' => $showtime->id,
                        'seat_id' => $seat->id,
                        'seat_code' => $seat->seat_code,
                        'seat_type' => $seat->seat_type,
                        'unit_price' => $snapshot['unit_price'],
                        'lock_status' => SeatLockStatus::Reserved,
                        'is_active' => 1,
                    ]);
                }
            } catch (UniqueConstraintViolationException|QueryException $exception) {
                $requestedCodes = $seats->pluck('seat_code')->values()->all();

                Log::channel('stack')->warning('Booking seat unique constraint conflict detected', [
                    'user_id' => $user->id,
                    'showtime_id' => $showtime->id,
                    'seat_codes' => $requestedCodes,
                    'error' => $exception->getMessage(),
                ]);

                throw new SeatUnavailableException($requestedCodes, $showtime->id, previous: $exception);
            }

            return $booking->load([
                'bookingSeats' => fn ($query) => $query->orderBy('seat_code'),
                'showtime.movie',
                'showtime.studio.cinema',
            ]);
        });

        Log::channel('stack')->info('Booking created with reserved seat hold', [
            'booking_id' => $booking->id,
            'booking_code' => $booking->booking_code,
            'user_id' => $booking->user_id,
            'showtime_id' => $booking->showtime_id,
            'seat_codes' => $booking->bookingSeats->pluck('seat_code')->values()->all(),
            'total_amount' => $booking->total_amount,
            'expires_at' => $booking->expires_at?->toIso8601String(),
        ]);

        return $booking;
    }
}
