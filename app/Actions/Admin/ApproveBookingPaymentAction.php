<?php

namespace App\Actions\Admin;

use App\Enums\BookingStatus;
use App\Enums\PaymentVerificationStatus;
use App\Enums\SeatLockStatus;
use App\Models\Booking;
use App\Models\BookingSeat;
use App\Models\Payment;
use App\Models\User;
use App\Services\BookingCodeGenerator;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Log;
use Illuminate\Validation\ValidationException;

class ApproveBookingPaymentAction
{
    public function __construct(
        private readonly BookingCodeGenerator $codeGenerator,
    ) {}

    public function handle(Booking $booking, User $admin): Booking
    {
        $approvedBooking = DB::transaction(function () use ($booking, $admin): Booking {
            $lockedBooking = Booking::query()
                ->whereKey($booking->id)
                ->lockForUpdate()
                ->firstOrFail();

            if ($lockedBooking->status !== BookingStatus::WaitingVerification) {
                Log::channel('stack')->warning('Admin payment approval blocked by idempotency guard', [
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
            $eTicketCode = $lockedBooking->eticket_code !== null && $lockedBooking->eticket_code !== ''
                ? $lockedBooking->eticket_code
                : $this->codeGenerator->generateETicketCode($verifiedAt);

            $lockedBooking->update([
                'status' => BookingStatus::Confirmed,
                'eticket_code' => $eTicketCode,
                'verified_by' => $admin->id,
                'verified_at' => $verifiedAt,
                'rejection_reason' => null,
            ]);

            BookingSeat::query()
                ->where('booking_id', $lockedBooking->id)
                ->update([
                    'lock_status' => SeatLockStatus::Buyout,
                    'is_active' => 1,
                ]);

            Payment::query()
                ->where('booking_id', $lockedBooking->id)
                ->where('status', PaymentVerificationStatus::Pending)
                ->update([
                    'status' => PaymentVerificationStatus::Approved,
                    'reviewed_by' => $admin->id,
                    'reviewed_at' => $verifiedAt,
                ]);

            return $lockedBooking->load([
                'bookingSeats' => fn ($query) => $query->orderBy('seat_code'),
                'latestPayment',
                'verifier:id,name,email',
            ]);
        });

        Log::channel('stack')->info('Admin approved booking payment', [
            'admin_id' => $admin->id,
            'booking_id' => $approvedBooking->id,
            'booking_code' => $approvedBooking->booking_code,
            'eticket_code' => $approvedBooking->eticket_code,
        ]);

        return $approvedBooking;
    }
}
