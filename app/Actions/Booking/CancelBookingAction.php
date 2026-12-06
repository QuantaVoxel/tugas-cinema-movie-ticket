<?php

namespace App\Actions\Booking;

use App\Enums\BookingStatus;
use App\Enums\SeatLockStatus;
use App\Models\Booking;
use App\Models\BookingSeat;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Log;
use Illuminate\Validation\ValidationException;

class CancelBookingAction
{
    public function handle(Booking $booking): Booking
    {
        $cancelledBooking = DB::transaction(function () use ($booking): Booking {
            $lockedBooking = Booking::query()
                ->whereKey($booking->id)
                ->lockForUpdate()
                ->firstOrFail();

            if ($lockedBooking->status !== BookingStatus::PendingPayment) {
                throw ValidationException::withMessages([
                    'booking' => 'Pesanan hanya dapat dibatalkan saat masih menunggu pembayaran.',
                ]);
            }

            $lockedBooking->update([
                'status' => BookingStatus::Cancelled,
                'cancelled_at' => now(),
            ]);

            BookingSeat::query()
                ->where('booking_id', $lockedBooking->id)
                ->update([
                    'lock_status' => SeatLockStatus::Released,
                    'is_active' => null,
                ]);

            return $lockedBooking->load('bookingSeats');
        });

        Log::channel('stack')->info('Booking cancelled by customer', [
            'booking_id' => $cancelledBooking->id,
            'booking_code' => $cancelledBooking->booking_code,
            'user_id' => $cancelledBooking->user_id,
        ]);

        return $cancelledBooking;
    }
}
