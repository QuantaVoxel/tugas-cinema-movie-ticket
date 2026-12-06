<?php

namespace App\Actions\Booking;

use App\Enums\BookingStatus;
use App\Enums\SeatLockStatus;
use App\Models\Booking;
use App\Models\BookingSeat;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Log;

class ExpirePendingBookingsAction
{
    public function handle(): int
    {
        $checkedAt = now();
        $expiredCount = 0;

        Booking::query()
            ->where('status', BookingStatus::PendingPayment)
            ->whereNotNull('expires_at')
            ->where('expires_at', '<', $checkedAt)
            ->select('id')
            ->orderBy('id')
            ->chunkById(100, function ($bookings) use (&$expiredCount): void {
                foreach ($bookings as $candidate) {
                    $didExpire = DB::transaction(function () use ($candidate): bool {
                        $lockedBooking = Booking::query()
                            ->whereKey($candidate->id)
                            ->lockForUpdate()
                            ->first();

                        if (! $lockedBooking instanceof Booking) {
                            return false;
                        }

                        if ($lockedBooking->status !== BookingStatus::PendingPayment) {
                            return false;
                        }

                        if ($lockedBooking->expires_at === null || ! $lockedBooking->expires_at->lt(now())) {
                            return false;
                        }

                        $lockedBooking->update([
                            'status' => BookingStatus::Expired,
                        ]);

                        BookingSeat::query()
                            ->where('booking_id', $lockedBooking->id)
                            ->update([
                                'lock_status' => SeatLockStatus::Released,
                                'is_active' => null,
                            ]);

                        return true;
                    });

                    if ($didExpire) {
                        $expiredCount++;
                    }
                }
            });

        Log::channel('stack')->info('Expired pending bookings scheduler completed', [
            'expired_count' => $expiredCount,
            'checked_at' => $checkedAt->toIso8601String(),
        ]);

        return $expiredCount;
    }
}
