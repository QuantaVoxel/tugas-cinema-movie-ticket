<?php

namespace App\Actions\Admin;

use App\Enums\BookingStatus;
use App\Enums\PaymentVerificationStatus;
use App\Enums\SeatLockStatus;
use App\Models\Booking;
use App\Models\BookingSeat;
use App\Models\Payment;
use App\Models\User;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Log;
use Illuminate\Validation\ValidationException;

class RejectBookingPaymentAction
{
    public function handle(Booking $booking, User $admin, string $rejectionReason): Booking
    {
        $normalizedReason = trim($rejectionReason);

        if (mb_strlen($normalizedReason) < 5) {
            throw ValidationException::withMessages([
                'rejection_reason' => 'Alasan penolakan minimal 5 karakter.',
            ]);
        }

        $rejectedBooking = DB::transaction(function () use ($booking, $admin, $normalizedReason): Booking {
            $lockedBooking = Booking::query()
                ->whereKey($booking->id)
                ->lockForUpdate()
                ->firstOrFail();

            if ($lockedBooking->status !== BookingStatus::WaitingVerification) {
                Log::channel('stack')->warning('Admin payment rejection blocked by idempotency guard', [
                    'admin_id' => $admin->id,
                    'booking_id' => $lockedBooking->id,
                    'booking_code' => $lockedBooking->booking_code,
                    'current_status' => $lockedBooking->status->value,
                ]);

                throw ValidationException::withMessages([
                    'booking' => 'Pesanan ini sudah diproses sebelumnya oleh Admin lain atau tidak lagi menunggu verifikasi.',
                ]);
            }

            $verifiedAt = now();

            $lockedBooking->update([
                'status' => BookingStatus::Rejected,
                'rejection_reason' => $normalizedReason,
                'verified_by' => $admin->id,
                'verified_at' => $verifiedAt,
            ]);

            BookingSeat::query()
                ->where('booking_id', $lockedBooking->id)
                ->update([
                    'lock_status' => SeatLockStatus::Released,
                    'is_active' => null,
                ]);

            Payment::query()
                ->where('booking_id', $lockedBooking->id)
                ->where('status', PaymentVerificationStatus::Pending)
                ->update([
                    'status' => PaymentVerificationStatus::Rejected,
                    'admin_note' => $normalizedReason,
                    'reviewed_by' => $admin->id,
                    'reviewed_at' => $verifiedAt,
                ]);

            return $lockedBooking->load([
                'bookingSeats' => fn ($query) => $query->orderBy('seat_code'),
                'latestPayment',
                'verifier:id,name,email',
            ]);
        });

        Log::channel('stack')->info('Admin rejected booking payment', [
            'admin_id' => $admin->id,
            'booking_id' => $rejectedBooking->id,
            'booking_code' => $rejectedBooking->booking_code,
            'rejection_reason' => $normalizedReason,
        ]);

        return $rejectedBooking;
    }
}
