<?php

namespace App\Actions\Booking;

use App\Enums\BookingStatus;
use App\Enums\PaymentVerificationStatus;
use App\Models\Booking;
use App\Models\Payment;
use App\Models\PaymentMethod;
use App\Services\Storage\MediaStorageService;
use Illuminate\Http\UploadedFile;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Log;
use Illuminate\Validation\ValidationException;
use Throwable;

class SubmitPaymentProofAction
{
    public function __construct(
        private readonly MediaStorageService $mediaStorage,
    ) {}

    public function handle(
        Booking $booking,
        PaymentMethod $paymentMethod,
        UploadedFile $proofFile,
        ?string $senderName = null,
        ?string $customerNote = null,
    ): Payment {
        /** @var array{path: string, mime: string, size: int}|null $storedProof */
        $storedProof = null;

        try {
            $payment = DB::transaction(function () use (
                $booking,
                $paymentMethod,
                $proofFile,
                $senderName,
                $customerNote,
                &$storedProof,
            ): Payment {
                $lockedBooking = Booking::query()
                    ->whereKey($booking->id)
                    ->lockForUpdate()
                    ->firstOrFail();

                if ($lockedBooking->status !== BookingStatus::PendingPayment) {
                    Log::channel('stack')->warning('Payment proof upload rejected due to invalid booking status', [
                        'booking_id' => $lockedBooking->id,
                        'booking_code' => $lockedBooking->booking_code,
                        'user_id' => $lockedBooking->user_id,
                        'status' => $lockedBooking->status->value,
                    ]);

                    throw ValidationException::withMessages([
                        'proof' => 'Bukti pembayaran hanya dapat diunggah saat pesanan berstatus menunggu pembayaran.',
                    ]);
                }

                if ($lockedBooking->expires_at === null || ! now()->lte($lockedBooking->expires_at)) {
                    Log::channel('stack')->warning('Payment proof upload rejected because hold expired', [
                        'booking_id' => $lockedBooking->id,
                        'booking_code' => $lockedBooking->booking_code,
                        'user_id' => $lockedBooking->user_id,
                        'expires_at' => $lockedBooking->expires_at?->toIso8601String(),
                    ]);

                    throw ValidationException::withMessages([
                        'proof' => 'Batas waktu pembayaran telah habis. Silakan buat pesanan baru.',
                    ]);
                }

                if (! $paymentMethod->is_active) {
                    throw ValidationException::withMessages([
                        'payment_method_id' => 'Metode pembayaran yang dipilih sudah tidak aktif.',
                    ]);
                }

                $storedProof = $this->mediaStorage->storePaymentProof($proofFile);
                $submittedAt = now();

                $payment = Payment::query()->create([
                    'booking_id' => $lockedBooking->id,
                    'payment_method_id' => $paymentMethod->id,
                    'payment_method_snapshot' => [
                        'name' => $paymentMethod->name,
                        'type' => $paymentMethod->type->value,
                        'account_number' => $paymentMethod->account_number,
                        'account_holder' => $paymentMethod->account_holder,
                    ],
                    'amount' => $lockedBooking->total_amount,
                    'proof_path' => $storedProof['path'],
                    'proof_mime' => $storedProof['mime'],
                    'proof_size' => $storedProof['size'],
                    'sender_name' => $senderName,
                    'customer_note' => $customerNote,
                    'status' => PaymentVerificationStatus::Pending,
                    'uploaded_at' => $submittedAt,
                ]);

                $lockedBooking->update([
                    'status' => BookingStatus::WaitingVerification,
                    'submitted_at' => $submittedAt,
                ]);

                return $payment;
            });
        } catch (Throwable $exception) {
            if ($storedProof !== null) {
                $this->mediaStorage->deletePrivate($storedProof['path']);
            }

            throw $exception;
        }

        Log::channel('stack')->info('Payment proof uploaded and booking moved to waiting verification', [
            'booking_id' => $booking->id,
            'booking_code' => $booking->booking_code,
            'user_id' => $booking->user_id,
            'payment_id' => $payment->id,
            'payment_method_id' => $paymentMethod->id,
            'proof_path' => $payment->proof_path,
        ]);

        return $payment;
    }
}
