<?php

namespace App\Http\Controllers\Customer;

use App\Actions\Booking\CancelBookingAction;
use App\Actions\Booking\CreateBookingAction;
use App\Http\Controllers\Controller;
use App\Http\Requests\Customer\StoreBookingRequest;
use App\Models\Booking;
use App\Models\BookingSeat;
use App\Models\Payment;
use App\Models\PaymentMethod;
use App\Models\User;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Gate;
use Inertia\Inertia;
use Inertia\Response;

class BookingController extends Controller
{
    public function store(StoreBookingRequest $request, CreateBookingAction $createBooking): RedirectResponse
    {
        $user = $request->user();
        abort_unless($user instanceof User, 401);

        $validated = $request->validated();
        /** @var array<int, int|string> $seatIds */
        $seatIds = $validated['seat_ids'];

        $booking = $createBooking->handle(
            user: $user,
            showtimeId: $request->integer('showtime_id'),
            seatIds: $seatIds,
        );

        return to_route('bookings.show', $booking)
            ->with('success', 'Kursi berhasil dikunci selama 15 menit. Silakan lakukan pembayaran manual sebelum batas waktu berakhir.');
    }

    public function show(Booking $booking): Response
    {
        Gate::authorize('view', $booking);

        $booking->load([
            'bookingSeats' => fn ($query) => $query->orderBy('seat_code'),
            'latestPayment',
            'showtime:id,movie_id,studio_id,show_date,starts_at,ends_at,regular_price,vip_price,status',
            'showtime.movie:id,title,poster_path,trailer_thumbnail_url,trailer_youtube_id,duration_minutes',
            'showtime.studio:id,cinema_id,name',
            'showtime.studio.cinema:id,name,city,timezone',
        ]);

        $showtime = $booking->showtime;
        $timezone = $showtime->studio->cinema->timezone ?: 'Asia/Jakarta';
        $localStart = $showtime->starts_at->copy()->setTimezone($timezone);

        $latestPayment = $booking->latestPayment;

        $paymentMethods = PaymentMethod::query()
            ->active()
            ->orderBy('sort_order')
            ->orderBy('id')
            ->get()
            ->map(static fn (PaymentMethod $method): array => [
                'id' => $method->id,
                'name' => $method->name,
                'type' => $method->type->value,
                'account_number' => $method->account_number,
                'account_holder' => $method->account_holder,
                'qr_code_path' => $method->qr_code_path,
                'qr_code_url' => $method->qr_code_url,
                'instructions' => $method->instructions,
                'is_active' => $method->is_active,
                'sort_order' => $method->sort_order,
            ])
            ->values()
            ->all();

        return Inertia::render('customer/BookingPayment', [
            'booking' => [
                'id' => $booking->id,
                'booking_code' => $booking->booking_code,
                'eticket_code' => $booking->eticket_code,
                'user_id' => $booking->user_id,
                'showtime_id' => $booking->showtime_id,
                'seat_count' => $booking->seat_count,
                'total_amount' => $booking->total_amount,
                'currency' => $booking->currency,
                'status' => $booking->status->value,
                'expires_at' => $booking->expires_at?->toIso8601String(),
                'submitted_at' => $booking->submitted_at?->toIso8601String(),
                'verified_at' => $booking->verified_at?->toIso8601String(),
                'rejection_reason' => $booking->rejection_reason,
                'cancelled_at' => $booking->cancelled_at?->toIso8601String(),
                'created_at' => $booking->created_at?->toIso8601String() ?? '',
                'seats' => $booking->bookingSeats->map(static fn (BookingSeat $seat): array => [
                    'id' => $seat->id,
                    'booking_id' => $seat->booking_id,
                    'seat_id' => $seat->seat_id,
                    'seat_code' => $seat->seat_code,
                    'seat_type' => $seat->seat_type->value,
                    'unit_price' => $seat->unit_price,
                    'lock_status' => $seat->lock_status->value,
                ])->values()->all(),
                'latest_payment' => $latestPayment instanceof Payment ? [
                    'id' => $latestPayment->id,
                    'booking_id' => $latestPayment->booking_id,
                    'payment_method_id' => $latestPayment->payment_method_id,
                    'payment_method_snapshot' => $latestPayment->payment_method_snapshot,
                    'amount' => $latestPayment->amount,
                    'proof_url' => route('bookings.payment-proof.file', $booking),
                    'proof_mime' => $latestPayment->proof_mime,
                    'proof_size' => $latestPayment->proof_size,
                    'sender_name' => $latestPayment->sender_name,
                    'customer_note' => $latestPayment->customer_note,
                    'status' => $latestPayment->status->value,
                    'admin_note' => $latestPayment->admin_note,
                    'uploaded_at' => $latestPayment->uploaded_at->toIso8601String(),
                    'reviewed_at' => $latestPayment->reviewed_at?->toIso8601String(),
                ] : null,
                'showtime' => [
                    'id' => $showtime->id,
                    'show_date' => $showtime->show_date->toDateString(),
                    'starts_at' => $showtime->starts_at->copy()->utc()->toIso8601String(),
                    'starts_at_time' => $localStart->format('H:i'),
                    'movie' => [
                        'id' => $showtime->movie->id,
                        'title' => $showtime->movie->title,
                        'poster_url' => $showtime->movie->poster_url,
                        'duration_minutes' => $showtime->movie->duration_minutes,
                    ],
                    'studio' => [
                        'id' => $showtime->studio->id,
                        'name' => $showtime->studio->name,
                        'cinema' => [
                            'id' => $showtime->studio->cinema->id,
                            'name' => $showtime->studio->cinema->name,
                            'city' => $showtime->studio->cinema->city,
                        ],
                    ],
                ],
            ],
            'paymentMethods' => $paymentMethods,
            'serverNow' => now()->toIso8601String(),
        ]);
    }

    public function cancel(Request $request, Booking $booking, CancelBookingAction $cancelBooking): RedirectResponse
    {
        Gate::authorize('cancel', $booking);

        $cancelBooking->handle($booking);

        return to_route('bookings.show', $booking)
            ->with('success', 'Pesanan berhasil dibatalkan dan kursi telah dilepas kembali.');
    }
}
