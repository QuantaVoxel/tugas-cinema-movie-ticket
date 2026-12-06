<?php

namespace App\Http\Controllers\Customer;

use App\Actions\Booking\SubmitPaymentProofAction;
use App\Http\Controllers\Controller;
use App\Http\Requests\Customer\StorePaymentProofRequest;
use App\Models\Booking;
use App\Models\Payment;
use App\Models\PaymentMethod;
use App\Services\Storage\MediaStorageService;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\UploadedFile;
use Illuminate\Support\Facades\Gate;
use Symfony\Component\HttpFoundation\StreamedResponse;

class PaymentProofController extends Controller
{
    public function store(
        StorePaymentProofRequest $request,
        Booking $booking,
        SubmitPaymentProofAction $submitPaymentProof,
    ): RedirectResponse {
        Gate::authorize('uploadProof', $booking);

        $validated = $request->validated();
        $paymentMethod = PaymentMethod::query()->findOrFail($request->integer('payment_method_id'));
        $proofFile = $request->file('proof');
        abort_unless($proofFile instanceof UploadedFile, 422);

        $senderName = is_string($validated['sender_name'] ?? null) ? $validated['sender_name'] : null;
        $customerNote = is_string($validated['customer_note'] ?? null) ? $validated['customer_note'] : null;

        $submitPaymentProof->handle(
            booking: $booking,
            paymentMethod: $paymentMethod,
            proofFile: $proofFile,
            senderName: $senderName,
            customerNote: $customerNote,
        );

        return to_route('bookings.show', $booking)
            ->with('success', 'Bukti pembayaran berhasil diunggah. Pesanan Anda sedang menunggu verifikasi Admin.');
    }

    public function show(Booking $booking, MediaStorageService $mediaStorage): StreamedResponse
    {
        Gate::authorize('viewProofFile', $booking);

        $payment = $booking->latestPayment()->first();

        if (! $payment instanceof Payment || $payment->proof_path === '') {
            abort(404);
        }

        $disk = $mediaStorage->privateDisk();

        if (! $disk->exists($payment->proof_path)) {
            abort(404);
        }

        $stream = $disk->readStream($payment->proof_path);

        if (! is_resource($stream)) {
            abort(404);
        }

        $extension = strtolower(pathinfo($payment->proof_path, PATHINFO_EXTENSION) ?: 'bin');
        $safeCode = preg_replace('/[^A-Za-z0-9_-]/', '', $booking->booking_code) ?: (string) $booking->id;
        $filename = "proof-{$safeCode}.{$extension}";
        $mimeType = $payment->proof_mime !== '' ? $payment->proof_mime : 'application/octet-stream';
        $fileSize = $payment->proof_size > 0 ? $payment->proof_size : $disk->size($payment->proof_path);

        return response()->stream(
            static function () use ($stream): void {
                try {
                    fpassthru($stream);
                } finally {
                    if (is_resource($stream)) {
                        fclose($stream);
                    }
                }
            },
            200,
            [
                'Content-Type' => $mimeType,
                'Content-Length' => (string) $fileSize,
                'Content-Disposition' => "inline; filename=\"{$filename}\"",
                'X-Content-Type-Options' => 'nosniff',
                'Cache-Control' => 'private, no-store',
            ],
        );
    }
}
