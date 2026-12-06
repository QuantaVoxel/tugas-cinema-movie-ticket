<?php

namespace App\Http\Controllers\Admin;

use App\Actions\Admin\ApproveBookingPaymentAction;
use App\Actions\Admin\RejectBookingPaymentAction;
use App\Enums\BookingStatus;
use App\Http\Controllers\Controller;
use App\Http\Requests\Admin\RejectPaymentRequest;
use App\Models\Booking;
use App\Models\BookingSeat;
use App\Models\Payment;
use App\Models\PaymentMethod;
use App\Models\User;
use Illuminate\Database\Eloquent\Builder;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Illuminate\Validation\ValidationException;
use Inertia\Inertia;
use Inertia\Response;

class PaymentVerificationController extends Controller
{
    /**
     * @var array<string, BookingStatus>
     */
    private const array ALLOWED_TABS = [
        BookingStatus::WaitingVerification->value => BookingStatus::WaitingVerification,
        BookingStatus::PendingPayment->value => BookingStatus::PendingPayment,
        BookingStatus::Confirmed->value => BookingStatus::Confirmed,
        BookingStatus::Rejected->value => BookingStatus::Rejected,
        BookingStatus::Expired->value => BookingStatus::Expired,
    ];

    public function index(Request $request): Response
    {
        $requestedStatus = is_string($request->query('status')) ? trim($request->query('status')) : '';
        $activeStatus = self::ALLOWED_TABS[$requestedStatus] ?? BookingStatus::WaitingVerification;

        $search = is_string($request->query('search')) ? trim($request->query('search')) : '';

        $query = Booking::query()
            ->with([
                'user:id,name,email',
                'verifier:id,name',
                'showtime:id,movie_id,studio_id,show_date,starts_at',
                'showtime.movie:id,title,poster_path,trailer_thumbnail_url,trailer_youtube_id,duration_minutes',
                'showtime.studio:id,cinema_id,name',
                'showtime.studio.cinema:id,name,city,timezone',
                'seats' => fn ($seatQuery) => $seatQuery
                    ->select(['id', 'booking_id', 'seat_id', 'seat_code', 'seat_type', 'unit_price', 'lock_status'])
                    ->orderBy('seat_code'),
                'latestPayment:id,booking_id,payment_method_id,payment_method_snapshot,amount,proof_path,proof_mime,proof_size,sender_name,customer_note,status,admin_note,uploaded_at,reviewed_by,reviewed_at',
                'latestPayment.paymentMethod:id,name,type',
            ])
            ->where('status', $activeStatus);

        if ($search !== '') {
            $like = '%'.$search.'%';
            $query->where(function (Builder $searchQuery) use ($like): void {
                $searchQuery
                    ->where('booking_code', 'like', $like)
                    ->orWhere('eticket_code', 'like', $like)
                    ->orWhereHas('user', function (Builder $userQuery) use ($like): void {
                        $userQuery->where('name', 'like', $like)
                            ->orWhere('email', 'like', $like);
                    });
            });
        }

        match ($activeStatus) {
            BookingStatus::WaitingVerification => $query
                ->orderBy('submitted_at')
                ->orderBy('id'),
            BookingStatus::Confirmed, BookingStatus::Rejected => $query
                ->orderByDesc('verified_at')
                ->orderByDesc('id'),
            default => $query
                ->orderByDesc('created_at')
                ->orderByDesc('id'),
        };

        $bookings = $query
            ->paginate(20)
            ->withQueryString()
            ->through(fn (Booking $booking): array => $this->formatBookingItem($booking));

        /** @var array<string, int|string> $rawCounts */
        $rawCounts = DB::table('bookings')
            ->selectRaw('status, COUNT(*) as aggregate')
            ->groupBy('status')
            ->pluck('aggregate', 'status')
            ->all();

        $statusCounts = [
            BookingStatus::WaitingVerification->value => (int) ($rawCounts[BookingStatus::WaitingVerification->value] ?? 0),
            BookingStatus::PendingPayment->value => (int) ($rawCounts[BookingStatus::PendingPayment->value] ?? 0),
            BookingStatus::Confirmed->value => (int) ($rawCounts[BookingStatus::Confirmed->value] ?? 0),
            BookingStatus::Rejected->value => (int) ($rawCounts[BookingStatus::Rejected->value] ?? 0),
            BookingStatus::Expired->value => (int) ($rawCounts[BookingStatus::Expired->value] ?? 0),
        ];

        return Inertia::render('admin/verifications/Index', [
            'bookings' => $bookings,
            'activeStatus' => $activeStatus->value,
            'search' => $search,
            'statusCounts' => $statusCounts,
            'pendingVerificationsCount' => $statusCounts[BookingStatus::WaitingVerification->value],
        ]);
    }

    public function show(Booking $booking): Response
    {
        $booking->load([
            'user:id,name,email,phone',
            'verifier:id,name,email',
            'showtime:id,movie_id,studio_id,show_date,starts_at,ends_at,regular_price,vip_price,status',
            'showtime.movie:id,title,poster_path,trailer_thumbnail_url,trailer_youtube_id,duration_minutes,genres',
            'showtime.studio:id,cinema_id,name',
            'showtime.studio.cinema:id,name,city,timezone',
            'seats' => fn ($seatQuery) => $seatQuery
                ->select(['id', 'booking_id', 'seat_id', 'seat_code', 'seat_type', 'unit_price', 'lock_status'])
                ->orderBy('seat_code'),
            'latestPayment.paymentMethod:id,name,type,account_number,account_holder',
            'latestPayment.reviewer:id,name',
        ]);

        $pendingVerificationsCount = Booking::query()
            ->where('status', BookingStatus::WaitingVerification)
            ->count();

        $queuePosition = null;

        if ($booking->status === BookingStatus::WaitingVerification) {
            $queuePosition = Booking::query()
                ->where('status', BookingStatus::WaitingVerification)
                ->where(function (Builder $queueQuery) use ($booking): void {
                    if ($booking->submitted_at !== null) {
                        $queueQuery->where('submitted_at', '<', $booking->submitted_at)
                            ->orWhere(function (Builder $tieQuery) use ($booking): void {
                                $tieQuery->where('submitted_at', $booking->submitted_at)
                                    ->where('id', '<=', $booking->id);
                            });
                    } else {
                        $queueQuery->whereNull('submitted_at')
                            ->where('id', '<=', $booking->id);
                    }
                })
                ->count();
        }

        return Inertia::render('admin/verifications/Show', [
            'booking' => $this->formatBookingDetail($booking),
            'queuePosition' => $queuePosition,
            'pendingVerificationsCount' => $pendingVerificationsCount,
        ]);
    }

    public function approve(
        Request $request,
        Booking $booking,
        ApproveBookingPaymentAction $approveAction,
    ): RedirectResponse {
        $admin = $request->user();
        abort_unless($admin instanceof User && $admin->isAdmin(), 403);

        try {
            $approvedBooking = $approveAction->handle($booking, $admin);
        } catch (ValidationException $exception) {
            if ($request->expectsJson()) {
                throw $exception;
            }

            $message = $exception->validator->errors()->first()
                ?: 'Pesanan ini sudah diproses oleh Admin lain.';

            return back()
                ->with('error', $message)
                ->withErrors($exception->errors());
        }

        $targetRoute = $request->input('return_to') === 'index'
            ? to_route('admin.verifications.index')
            : to_route('admin.verifications.show', $approvedBooking);

        return $targetRoute->with(
            'success',
            "Pembayaran {$approvedBooking->booking_code} disetujui. E-Ticket {$approvedBooking->eticket_code} telah diterbitkan.",
        );
    }

    public function reject(
        RejectPaymentRequest $request,
        Booking $booking,
        RejectBookingPaymentAction $rejectAction,
    ): RedirectResponse {
        $admin = $request->user();
        abort_unless($admin instanceof User && $admin->isAdmin(), 403);

        $reason = (string) $request->validated('rejection_reason');

        try {
            $rejectedBooking = $rejectAction->handle($booking, $admin, $reason);
        } catch (ValidationException $exception) {
            if ($request->expectsJson()) {
                throw $exception;
            }

            $message = $exception->validator->errors()->first()
                ?: 'Pesanan ini sudah diproses oleh Admin lain.';

            return back()
                ->withInput()
                ->with('error', $message)
                ->withErrors($exception->errors());
        }

        $targetRoute = $request->input('return_to') === 'index'
            ? to_route('admin.verifications.index')
            : to_route('admin.verifications.show', $rejectedBooking);

        return $targetRoute->with(
            'success',
            "Pembayaran {$rejectedBooking->booking_code} ditolak dan kursi telah dilepas kembali ke peta kursi.",
        );
    }

    /**
     * @return array<string, mixed>
     */
    private function formatBookingItem(Booking $booking): array
    {
        $showtime = $booking->showtime;
        $timezone = $showtime->studio->cinema->timezone ?: 'Asia/Jakarta';
        $localStart = $showtime->starts_at->copy()->setTimezone($timezone);
        $latestPayment = $booking->latestPayment;

        return [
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
            'verified_by' => $booking->verified_by,
            'verified_at' => $booking->verified_at?->toIso8601String(),
            'rejection_reason' => $booking->rejection_reason,
            'cancelled_at' => $booking->cancelled_at?->toIso8601String(),
            'created_at' => $booking->created_at?->toIso8601String() ?? '',
            'user' => [
                'id' => $booking->user->id,
                'name' => $booking->user->name,
                'email' => $booking->user->email,
            ],
            'verifier' => $booking->verifier instanceof User ? [
                'id' => $booking->verifier->id,
                'name' => $booking->verifier->name,
            ] : null,
            'seats' => $booking->seats->map(static fn (BookingSeat $seat): array => [
                'id' => $seat->id,
                'booking_id' => $seat->booking_id,
                'seat_id' => $seat->seat_id,
                'seat_code' => $seat->seat_code,
                'seat_type' => $seat->seat_type->value,
                'unit_price' => $seat->unit_price,
                'lock_status' => $seat->lock_status->value,
            ])->values()->all(),
            'latest_payment' => $this->formatPayment($booking, $latestPayment),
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
        ];
    }

    /**
     * @return array<string, mixed>
     */
    private function formatBookingDetail(Booking $booking): array
    {
        $base = $this->formatBookingItem($booking);
        $showtime = $booking->showtime;
        $timezone = $showtime->studio->cinema->timezone ?: 'Asia/Jakarta';
        $localStart = $showtime->starts_at->copy()->setTimezone($timezone);
        $localEnd = $showtime->ends_at->copy()->setTimezone($timezone);

        $base['user'] = [
            'id' => $booking->user->id,
            'name' => $booking->user->name,
            'email' => $booking->user->email,
            'phone' => $booking->user->phone,
        ];

        $base['verifier'] = $booking->verifier instanceof User ? [
            'id' => $booking->verifier->id,
            'name' => $booking->verifier->name,
            'email' => $booking->verifier->email,
        ] : null;

        /** @var array<string, mixed> $showtimePayload */
        $showtimePayload = $base['showtime'];
        $showtimePayload['ends_at_time'] = $localEnd->format('H:i');
        $localStart->locale('id');
        $showtimePayload['formatted_date'] = $localStart->translatedFormat('l, d F Y');
        $showtimePayload['movie']['genres'] = $showtime->movie->genres ?? [];
        $base['showtime'] = $showtimePayload;

        return $base;
    }

    /**
     * @return array<string, mixed>|null
     */
    private function formatPayment(Booking $booking, ?Payment $payment): ?array
    {
        if (! $payment instanceof Payment) {
            return null;
        }

        $method = $payment->relationLoaded('paymentMethod') ? $payment->paymentMethod : null;
        $reviewer = $payment->relationLoaded('reviewer') ? $payment->reviewer : null;

        return [
            'id' => $payment->id,
            'booking_id' => $payment->booking_id,
            'payment_method_id' => $payment->payment_method_id,
            'payment_method_snapshot' => $payment->payment_method_snapshot,
            'amount' => $payment->amount,
            'proof_url' => route('bookings.payment-proof.file', $booking),
            'proof_mime' => $payment->proof_mime,
            'proof_size' => $payment->proof_size,
            'sender_name' => $payment->sender_name,
            'customer_note' => $payment->customer_note,
            'status' => $payment->status->value,
            'admin_note' => $payment->admin_note,
            'uploaded_at' => $payment->uploaded_at->toIso8601String(),
            'reviewed_by' => $payment->reviewed_by,
            'reviewed_at' => $payment->reviewed_at?->toIso8601String(),
            'payment_method' => $method instanceof PaymentMethod ? [
                'id' => $method->id,
                'name' => $method->name,
                'type' => $method->type->value,
                'account_number' => $method->account_number,
                'account_holder' => $method->account_holder,
            ] : null,
            'reviewer' => $reviewer instanceof User ? [
                'id' => $reviewer->id,
                'name' => $reviewer->name,
            ] : null,
        ];
    }
}
