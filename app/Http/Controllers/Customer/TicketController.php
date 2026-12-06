<?php

namespace App\Http\Controllers\Customer;

use App\Enums\BookingStatus;
use App\Http\Controllers\Controller;
use App\Models\Booking;
use App\Models\BookingSeat;
use App\Models\Payment;
use App\Models\User;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Gate;
use Inertia\Inertia;
use Inertia\Response;

class TicketController extends Controller
{
    public function index(Request $request): Response
    {
        $user = $request->user();
        abort_unless($user instanceof User, 401);

        $bookings = Booking::query()
            ->where('user_id', $user->id)
            ->with([
                'showtime:id,movie_id,studio_id,show_date,starts_at,ends_at',
                'showtime.movie:id,title,poster_path,trailer_thumbnail_url,trailer_youtube_id,duration_minutes,genres',
                'showtime.studio:id,cinema_id,name',
                'showtime.studio.cinema:id,name,city,timezone',
                'seats' => fn ($seatQuery) => $seatQuery
                    ->select(['id', 'booking_id', 'seat_id', 'seat_code', 'seat_type', 'unit_price', 'lock_status'])
                    ->orderBy('seat_code'),
                'latestPayment:id,booking_id,payment_method_id,payment_method_snapshot,amount,proof_mime,proof_size,sender_name,customer_note,status,admin_note,uploaded_at,reviewed_at',
            ])
            ->latest('created_at')
            ->latest('id')
            ->get();

        $activeTickets = [];
        $pendingTickets = [];
        $historyTickets = [];

        foreach ($bookings as $booking) {
            $payload = $this->formatBooking($booking);

            if ($booking->status === BookingStatus::Confirmed) {
                $activeTickets[] = $payload;
            } elseif (
                $booking->status === BookingStatus::PendingPayment
                || $booking->status === BookingStatus::WaitingVerification
            ) {
                $pendingTickets[] = $payload;
            } else {
                $historyTickets[] = $payload;
            }
        }

        return Inertia::render('customer/Tickets', [
            'activeTickets' => $activeTickets,
            'pendingTickets' => $pendingTickets,
            'historyTickets' => $historyTickets,
            'counts' => [
                'active' => count($activeTickets),
                'pending' => count($pendingTickets),
                'history' => count($historyTickets),
                'total' => $bookings->count(),
            ],
            'serverNow' => now()->toIso8601String(),
        ]);
    }

    public function show(Booking $booking): Response
    {
        Gate::authorize('view', $booking);

        $booking->load([
            'user:id,name,email',
            'verifier:id,name',
            'bookingSeats' => fn ($seatQuery) => $seatQuery->orderBy('seat_code'),
            'latestPayment:id,booking_id,payment_method_id,payment_method_snapshot,amount,proof_mime,proof_size,sender_name,customer_note,status,admin_note,uploaded_at,reviewed_at',
            'showtime:id,movie_id,studio_id,show_date,starts_at,ends_at,regular_price,vip_price,status',
            'showtime.movie:id,title,poster_path,trailer_thumbnail_url,trailer_youtube_id,duration_minutes,genres',
            'showtime.studio:id,cinema_id,name',
            'showtime.studio.cinema:id,name,city,address,timezone',
        ]);

        $showtime = $booking->showtime;
        $timezone = $showtime->studio->cinema->timezone ?: 'Asia/Jakarta';
        $localStart = $showtime->starts_at->copy()->setTimezone($timezone);

        $localStart->locale('id');

        $eTicket = $booking->status === BookingStatus::Confirmed && $booking->eticket_code !== null
            ? [
                'booking_code' => $booking->booking_code,
                'eticket_code' => $booking->eticket_code,
                'movie_title' => $showtime->movie->title,
                'cinema_name' => $showtime->studio->cinema->name,
                'studio_name' => $showtime->studio->name,
                'starts_at' => $showtime->starts_at->copy()->utc()->toIso8601String(),
                'starts_at_time' => $localStart->format('H:i'),
                'show_date_formatted' => $localStart->translatedFormat('l, d F Y'),
                'seats' => $booking->bookingSeats
                    ->map(static fn (BookingSeat $seat): string => $seat->seat_code)
                    ->values()
                    ->all(),
                'total_amount' => $booking->total_amount,
                'currency' => $booking->currency,
                'holder_name' => $booking->user->name,
                'confirmed_at' => ($booking->verified_at ?? $booking->updated_at ?? now())->toIso8601String(),
            ]
            : null;

        return Inertia::render('customer/TicketShow', [
            'booking' => $this->formatBooking($booking, includeAddress: true),
            'eTicket' => $eTicket,
            'serverNow' => now()->toIso8601String(),
        ]);
    }

    /**
     * @return array<string, mixed>
     */
    private function formatBooking(Booking $booking, bool $includeAddress = false): array
    {
        $showtime = $booking->showtime;
        $timezone = $showtime->studio->cinema->timezone ?: 'Asia/Jakarta';
        $localStart = $showtime->starts_at->copy()->setTimezone($timezone);
        $localEnd = $showtime->ends_at->copy()->setTimezone($timezone);
        $seats = $booking->relationLoaded('bookingSeats') ? $booking->bookingSeats : $booking->seats;
        $latestPayment = $booking->latestPayment;

        $cinemaPayload = [
            'id' => $showtime->studio->cinema->id,
            'name' => $showtime->studio->cinema->name,
            'city' => $showtime->studio->cinema->city,
        ];

        if ($includeAddress) {
            $cinemaPayload['address'] = $showtime->studio->cinema->address;
        }

        $localStart->locale('id');

        $payload = [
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
            'seats' => $seats->map(static fn (BookingSeat $seat): array => [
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
                'ends_at_time' => $localEnd->format('H:i'),
                'formatted_date' => $localStart->translatedFormat('l, d F Y'),
                'movie' => [
                    'id' => $showtime->movie->id,
                    'title' => $showtime->movie->title,
                    'poster_url' => $showtime->movie->poster_url,
                    'duration_minutes' => $showtime->movie->duration_minutes,
                    'genres' => $showtime->movie->genres ?? [],
                ],
                'studio' => [
                    'id' => $showtime->studio->id,
                    'name' => $showtime->studio->name,
                    'cinema' => $cinemaPayload,
                ],
            ],
        ];

        if ($booking->relationLoaded('user')) {
            $payload['user'] = [
                'id' => $booking->user->id,
                'name' => $booking->user->name,
                'email' => $booking->user->email,
            ];
        }

        return $payload;
    }
}
