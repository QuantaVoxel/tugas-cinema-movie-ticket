<?php

use App\Actions\Admin\ApproveBookingPaymentAction;
use App\Actions\Admin\GenerateStudioSeatsAction;
use App\Actions\Admin\RejectBookingPaymentAction;
use App\Enums\BookingStatus;
use App\Enums\PaymentVerificationStatus;
use App\Enums\SeatLockStatus;
use App\Enums\ShowtimeStatus;
use App\Models\Booking;
use App\Models\BookingSeat;
use App\Models\Cinema;
use App\Models\Movie;
use App\Models\Payment;
use App\Models\PaymentMethod;
use App\Models\Seat;
use App\Models\Showtime;
use App\Models\Studio;
use App\Models\User;
use Illuminate\Http\UploadedFile;
use Illuminate\Support\Facades\Log;
use Illuminate\Support\Facades\Storage;
use Illuminate\Validation\ValidationException;
use Inertia\Testing\AssertableInertia as Assert;
use Psr\Log\LoggerInterface;

/**
 * @return array{cinema: Cinema, studio: Studio, movie: Movie, showtime: Showtime, regularSeat: Seat, secondRegularSeat: Seat, vipSeat: Seat, paymentMethod: PaymentMethod}
 */
function createVerificationFixture(): array
{
    $cinema = Cinema::factory()->create(['name' => 'Prospect Mall', 'city' => 'Jakarta Selatan']);
    $studio = Studio::factory()->create(['cinema_id' => $cinema->id, 'name' => 'Studio 1']);
    app(GenerateStudioSeatsAction::class)->handle($studio);

    $movie = Movie::factory()->nowPlaying()->create([
        'title' => 'Ford v Ferrari',
        'duration_minutes' => 152,
        'synopsis' => 'Kisah perancang mobil dan pembalap legendaris.',
        'poster_path' => 'movies/posters/ford-v-ferrari.jpg',
        'genres' => ['Action', 'Drama'],
    ]);

    $showtime = Showtime::factory()->create([
        'movie_id' => $movie->id,
        'studio_id' => $studio->id,
        'regular_price' => 50000,
        'vip_price' => 85000,
        'status' => ShowtimeStatus::Active,
    ]);

    $regularSeat = Seat::query()
        ->where('studio_id', $studio->id)
        ->where('seat_code', 'R4-S6')
        ->firstOrFail();

    $secondRegularSeat = Seat::query()
        ->where('studio_id', $studio->id)
        ->where('seat_code', 'R4-S7')
        ->firstOrFail();

    $vipSeat = Seat::query()
        ->where('studio_id', $studio->id)
        ->where('seat_code', 'R8-S5')
        ->firstOrFail();

    $paymentMethod = PaymentMethod::factory()->create([
        'name' => 'Bank BCA',
        'is_active' => true,
    ]);

    return compact('cinema', 'studio', 'movie', 'showtime', 'regularSeat', 'secondRegularSeat', 'vipSeat', 'paymentMethod');
}

function createSubmittedBooking(
    User $customer,
    Showtime $showtime,
    Seat $seat,
    PaymentMethod $paymentMethod,
    array $bookingOverrides = [],
    array $paymentOverrides = [],
): Booking {
    $booking = Booking::factory()->waitingVerification()->create([
        'user_id' => $customer->id,
        'showtime_id' => $showtime->id,
        'seat_count' => 1,
        'total_amount' => $seat->seat_type->value === 'vip' ? $showtime->vip_price : $showtime->regular_price,
        ...$bookingOverrides,
    ]);

    BookingSeat::factory()->create([
        'booking_id' => $booking->id,
        'showtime_id' => $showtime->id,
        'seat_id' => $seat->id,
        'seat_code' => $seat->seat_code,
        'seat_type' => $seat->seat_type,
        'unit_price' => $booking->total_amount,
        'lock_status' => SeatLockStatus::Reserved,
        'is_active' => 1,
    ]);

    Payment::factory()->create([
        'booking_id' => $booking->id,
        'payment_method_id' => $paymentMethod->id,
        'amount' => $booking->total_amount,
        'status' => PaymentVerificationStatus::Pending,
        'uploaded_at' => $booking->submitted_at ?? now(),
        ...$paymentOverrides,
    ]);

    return $booking;
}

beforeEach(function (): void {
    $this->withoutVite();
});

it('restricts admin verification routes to admins and requires authentication for customer tickets', function (): void {
    $fixture = createVerificationFixture();
    $customer = User::factory()->customer()->create();
    $booking = createSubmittedBooking($customer, $fixture['showtime'], $fixture['regularSeat'], $fixture['paymentMethod']);

    $this->get(route('admin.verifications.index'))->assertRedirect(route('login'));
    $this->get(route('admin.verifications.show', $booking))->assertRedirect(route('login'));
    $this->post(route('admin.verifications.approve', $booking))->assertRedirect(route('login'));
    $this->post(route('admin.verifications.reject', $booking), ['rejection_reason' => 'Bukti tidak valid'])->assertRedirect(route('login'));

    $this->get(route('tickets.index'))->assertRedirect(route('login'));
    $this->get(route('tickets.show', $booking))->assertRedirect(route('login'));

    $this->actingAs($customer)->get(route('admin.verifications.index'))->assertForbidden();
    $this->actingAs($customer)->get(route('admin.verifications.show', $booking))->assertForbidden();
    $this->actingAs($customer)->post(route('admin.verifications.approve', $booking))->assertForbidden();
    $this->actingAs($customer)->post(route('admin.verifications.reject', $booking), [
        'rejection_reason' => 'Bukti tidak valid',
    ])->assertForbidden();
});

it('displays waiting verification bookings in FIFO submitted_at ASC order with status tabs and authorized proof preview', function (): void {
    Storage::fake('local');

    $fixture = createVerificationFixture();
    $admin = User::factory()->admin()->create();
    $customer = User::factory()->customer()->create();

    $thirdSeat = Seat::query()
        ->where('studio_id', $fixture['studio']->id)
        ->where('seat_code', 'R5-S1')
        ->firstOrFail();

    // Create out of chronological order to prove sorting uses submitted_at ASC (FIFO)
    $secondSubmitted = createSubmittedBooking($customer, $fixture['showtime'], $fixture['secondRegularSeat'], $fixture['paymentMethod'], [
        'booking_code' => 'CT-20261207-FIFO2',
        'submitted_at' => now()->subMinutes(10),
    ]);

    $firstSubmitted = createSubmittedBooking($customer, $fixture['showtime'], $fixture['regularSeat'], $fixture['paymentMethod'], [
        'booking_code' => 'CT-20261207-FIFO1',
        'submitted_at' => now()->subMinutes(30),
    ]);

    $thirdSubmitted = createSubmittedBooking($customer, $fixture['showtime'], $thirdSeat, $fixture['paymentMethod'], [
        'booking_code' => 'CT-20261207-FIFO3',
        'submitted_at' => now()->subMinutes(5),
    ]);

    $pendingPayment = Booking::factory()->create([
        'user_id' => $customer->id,
        'showtime_id' => $fixture['showtime']->id,
        'booking_code' => 'CT-20261207-PEND',
        'status' => BookingStatus::PendingPayment,
    ]);

    $confirmed = Booking::factory()->confirmed()->create([
        'user_id' => $customer->id,
        'showtime_id' => $fixture['showtime']->id,
        'booking_code' => 'CT-20261207-CONF',
    ]);

    $rejected = Booking::factory()->create([
        'user_id' => $customer->id,
        'showtime_id' => $fixture['showtime']->id,
        'booking_code' => 'CT-20261207-REJC',
        'status' => BookingStatus::Rejected,
        'rejection_reason' => 'Nominal transfer kurang.',
        'verified_at' => now()->subMinutes(2),
    ]);

    $expired = Booking::factory()->create([
        'user_id' => $customer->id,
        'showtime_id' => $fixture['showtime']->id,
        'booking_code' => 'CT-20261207-EXPR',
        'status' => BookingStatus::Expired,
    ]);

    $this->actingAs($admin)
        ->get(route('admin.verifications.index'))
        ->assertOk()
        ->assertInertia(fn (Assert $page): Assert => $page
            ->component('admin/verifications/Index')
            ->where('activeStatus', 'waiting_verification')
            ->where('pendingVerificationsCount', 3)
            ->where('statusCounts.waiting_verification', 3)
            ->where('statusCounts.pending_payment', 1)
            ->where('statusCounts.confirmed', 1)
            ->where('statusCounts.rejected', 1)
            ->where('statusCounts.expired', 1)
            ->has('bookings.data', 3)
            ->where('bookings.data.0.booking_code', $firstSubmitted->booking_code)
            ->where('bookings.data.1.booking_code', $secondSubmitted->booking_code)
            ->where('bookings.data.2.booking_code', $thirdSubmitted->booking_code)
        );

    foreach ([
        'pending_payment' => $pendingPayment->booking_code,
        'confirmed' => $confirmed->booking_code,
        'rejected' => $rejected->booking_code,
        'expired' => $expired->booking_code,
    ] as $tab => $expectedCode) {
        $this->actingAs($admin)
            ->get(route('admin.verifications.index', ['status' => $tab]))
            ->assertOk()
            ->assertInertia(fn (Assert $page): Assert => $page
                ->component('admin/verifications/Index')
                ->where('activeStatus', $tab)
                ->has('bookings.data', 1)
                ->where('bookings.data.0.booking_code', $expectedCode)
            );
    }

    $storedProof = Storage::disk('local')->putFileAs(
        'payment-proofs/2026-12',
        UploadedFile::fake()->create('proof.pdf', 120, 'application/pdf'),
        'proof-fifo-2.pdf',
    );

    $secondSubmitted->latestPayment()->firstOrFail()->update([
        'proof_path' => $storedProof,
        'proof_mime' => 'application/pdf',
    ]);

    $this->actingAs($admin)
        ->get(route('admin.verifications.show', $secondSubmitted))
        ->assertOk()
        ->assertInertia(fn (Assert $page): Assert => $page
            ->component('admin/verifications/Show')
            ->where('booking.id', $secondSubmitted->id)
            ->where('queuePosition', 2)
            ->where('booking.latest_payment.proof_mime', 'application/pdf')
            ->where('booking.latest_payment.proof_url', route('bookings.payment-proof.file', $secondSubmitted))
        );

    $this->actingAs($admin)
        ->get(route('bookings.payment-proof.file', $secondSubmitted))
        ->assertOk()
        ->assertHeader('Content-Type', 'application/pdf')
        ->assertHeader('X-Content-Type-Options', 'nosniff');
});

it('approves waiting verification payment atomically to confirmed with BUYOUT seats, unique eticket_code, and audit log', function (): void {
    $this->travelTo(now()->startOfSecond());

    $logger = Mockery::mock(LoggerInterface::class);
    $logger->shouldReceive('info')
        ->once()
        ->withArgs(fn (string $message, array $context): bool => str_contains($message, 'approved')
            && isset($context['admin_id'], $context['booking_id'], $context['booking_code'], $context['eticket_code'])
        );
    $logger->shouldReceive('warning')->once();
    Log::shouldReceive('channel')->with('stack')->andReturn($logger);

    $fixture = createVerificationFixture();
    $admin = User::factory()->admin()->create();
    $customer = User::factory()->customer()->create();
    $otherCustomer = User::factory()->customer()->create();

    $booking = createSubmittedBooking($customer, $fixture['showtime'], $fixture['vipSeat'], $fixture['paymentMethod'], [
        'booking_code' => 'CT-20261207-APRV',
        'submitted_at' => now()->subMinutes(5),
    ]);

    $this->actingAs($admin)
        ->post(route('admin.verifications.approve', $booking))
        ->assertRedirect(route('admin.verifications.show', $booking))
        ->assertSessionHas('success');

    $booking->refresh();
    $bookingSeat = BookingSeat::query()->where('booking_id', $booking->id)->firstOrFail();
    $payment = Payment::query()->where('booking_id', $booking->id)->firstOrFail();

    expect($booking->status)->toBe(BookingStatus::Confirmed)
        ->and($booking->eticket_code)->toMatch('/^ETK-\d{8}-[A-Z0-9]{4}$/')
        ->and($booking->verified_by)->toBe($admin->id)
        ->and($booking->verified_at?->equalTo(now()))->toBeTrue()
        ->and($bookingSeat->lock_status)->toBe(SeatLockStatus::Buyout)
        ->and($bookingSeat->is_active)->toBe(1)
        ->and($payment->status)->toBe(PaymentVerificationStatus::Approved)
        ->and($payment->reviewed_by)->toBe($admin->id)
        ->and($payment->reviewed_at?->equalTo(now()))->toBeTrue();

    // BUYOUT seat remains permanently locked and cannot be booked by another customer
    $this->actingAs($otherCustomer)
        ->postJson(route('bookings.store'), [
            'showtime_id' => $fixture['showtime']->id,
            'seat_ids' => [$fixture['vipSeat']->id],
        ])
        ->assertUnprocessable()
        ->assertJsonPath('unavailable_seats.0', 'R8-S5');
});

it('requires rejection_reason min 5 chars, rejects booking, releases seats with is_active NULL for rebooking, and logs audit', function (): void {
    $this->travelTo(now()->startOfSecond());

    $logger = Mockery::mock(LoggerInterface::class);
    $logger->shouldReceive('info')
        ->once()
        ->withArgs(fn (string $message, array $context): bool => str_contains($message, 'rejected')
            && isset($context['admin_id'], $context['booking_id'], $context['booking_code'], $context['rejection_reason'])
        );
    $logger->shouldReceive('info')
        ->once()
        ->withArgs(fn (string $message): bool => str_contains($message, 'Booking created'));
    Log::shouldReceive('channel')->with('stack')->andReturn($logger);

    $fixture = createVerificationFixture();
    $admin = User::factory()->admin()->create();
    $customer = User::factory()->customer()->create();
    $otherCustomer = User::factory()->customer()->create();

    $booking = createSubmittedBooking($customer, $fixture['showtime'], $fixture['regularSeat'], $fixture['paymentMethod'], [
        'booking_code' => 'CT-20261207-RJCT',
        'submitted_at' => now()->subMinutes(4),
    ]);

    // Empty, whitespace-only, and < 5 chars must fail validation
    $this->actingAs($admin)
        ->post(route('admin.verifications.reject', $booking), [
            'rejection_reason' => '',
        ])
        ->assertSessionHasErrors('rejection_reason');

    $this->actingAs($admin)
        ->post(route('admin.verifications.reject', $booking), [
            'rejection_reason' => '     ',
        ])
        ->assertSessionHasErrors('rejection_reason');

    $this->actingAs($admin)
        ->post(route('admin.verifications.reject', $booking), [
            'rejection_reason' => 'Abcd',
        ])
        ->assertSessionHasErrors('rejection_reason');

    expect($booking->fresh()?->status)->toBe(BookingStatus::WaitingVerification);

    $reason = 'Nominal transfer tidak sesuai total tagihan.';

    $this->actingAs($admin)
        ->post(route('admin.verifications.reject', $booking), [
            'rejection_reason' => $reason,
        ])
        ->assertRedirect(route('admin.verifications.show', $booking))
        ->assertSessionHas('success');

    $booking->refresh();
    $bookingSeat = BookingSeat::query()->where('booking_id', $booking->id)->firstOrFail();
    $payment = Payment::query()->where('booking_id', $booking->id)->firstOrFail();

    expect($booking->status)->toBe(BookingStatus::Rejected)
        ->and($booking->rejection_reason)->toBe($reason)
        ->and($booking->eticket_code)->toBeNull()
        ->and($booking->verified_by)->toBe($admin->id)
        ->and($booking->verified_at?->equalTo(now()))->toBeTrue()
        ->and($bookingSeat->lock_status)->toBe(SeatLockStatus::Released)
        ->and($bookingSeat->is_active)->toBeNull()
        ->and($payment->status)->toBe(PaymentVerificationStatus::Rejected)
        ->and($payment->admin_note)->toBe($reason)
        ->and($payment->reviewed_by)->toBe($admin->id)
        ->and($payment->reviewed_at?->equalTo(now()))->toBeTrue();

    // Released seat can immediately be booked again by another customer
    $this->actingAs($otherCustomer)
        ->post(route('bookings.store'), [
            'showtime_id' => $fixture['showtime']->id,
            'seat_ids' => [$fixture['regularSeat']->id],
        ])
        ->assertRedirect();

    $rebooked = Booking::query()->where('user_id', $otherCustomer->id)->firstOrFail();
    expect($rebooked->status)->toBe(BookingStatus::PendingPayment)
        ->and(BookingSeat::query()->where('showtime_id', $fixture['showtime']->id)->where('seat_id', $fixture['regularSeat']->id)->count())->toBe(2);
});

it('enforces idempotency guard when two admins process the same waiting verification booking', function (): void {
    $fixture = createVerificationFixture();
    $firstAdmin = User::factory()->admin()->create();
    $secondAdmin = User::factory()->admin()->create();
    $customer = User::factory()->customer()->create();

    $bookingA = createSubmittedBooking($customer, $fixture['showtime'], $fixture['regularSeat'], $fixture['paymentMethod'], [
        'booking_code' => 'CT-20261207-IDEM1',
    ]);

    $bookingB = createSubmittedBooking($customer, $fixture['showtime'], $fixture['secondRegularSeat'], $fixture['paymentMethod'], [
        'booking_code' => 'CT-20261207-IDEM2',
    ]);

    // Admin 1 approves bookingA
    $this->actingAs($firstAdmin)
        ->post(route('admin.verifications.approve', $bookingA))
        ->assertRedirect();

    $firstETicketCode = $bookingA->fresh()?->eticket_code;

    // Admin 2 attempts to approve or reject bookingA -> blocked by idempotency guard
    $this->actingAs($secondAdmin)
        ->post(route('admin.verifications.approve', $bookingA))
        ->assertSessionHas('error')
        ->assertSessionHasErrors('booking');

    $this->actingAs($secondAdmin)
        ->postJson(route('admin.verifications.reject', $bookingA), [
            'rejection_reason' => 'Percobaan reject ulang admin kedua',
        ])
        ->assertUnprocessable()
        ->assertJsonValidationErrors('booking');

    $bookingA->refresh();
    $seatA = BookingSeat::query()->where('booking_id', $bookingA->id)->firstOrFail();

    expect($bookingA->status)->toBe(BookingStatus::Confirmed)
        ->and($bookingA->eticket_code)->toBe($firstETicketCode)
        ->and($bookingA->verified_by)->toBe($firstAdmin->id)
        ->and($seatA->lock_status)->toBe(SeatLockStatus::Buyout)
        ->and($seatA->is_active)->toBe(1);

    // Admin 1 rejects bookingB; Admin 2 cannot approve or reject it afterwards
    app(RejectBookingPaymentAction::class)->handle($bookingB, $firstAdmin, 'Bukti transfer buram.');

    expect(fn () => app(ApproveBookingPaymentAction::class)->handle($bookingB, $secondAdmin))
        ->toThrow(ValidationException::class);

    expect($bookingB->fresh()?->status)->toBe(BookingStatus::Rejected)
        ->and($bookingB->fresh()?->verified_by)->toBe($firstAdmin->id);
});

it('renders customer Tickets and TicketShow pages cleanly and enforces anti-IDOR policy', function (): void {
    $fixture = createVerificationFixture();
    $owner = User::factory()->customer()->create(['name' => 'Andi Pembeli']);
    $intruder = User::factory()->customer()->create();
    $admin = User::factory()->admin()->create();

    $confirmedBooking = Booking::factory()->confirmed()->create([
        'user_id' => $owner->id,
        'showtime_id' => $fixture['showtime']->id,
        'booking_code' => 'CT-20261207-ETK1',
        'eticket_code' => 'ETK-20261207-99A4',
        'seat_count' => 1,
        'total_amount' => 85000,
    ]);
    BookingSeat::factory()->buyout()->create([
        'booking_id' => $confirmedBooking->id,
        'showtime_id' => $fixture['showtime']->id,
        'seat_id' => $fixture['vipSeat']->id,
        'seat_code' => 'R8-S5',
        'seat_type' => $fixture['vipSeat']->seat_type,
        'unit_price' => 85000,
    ]);

    $pendingBooking = Booking::factory()->create([
        'user_id' => $owner->id,
        'showtime_id' => $fixture['showtime']->id,
        'booking_code' => 'CT-20261207-PND1',
        'status' => BookingStatus::PendingPayment,
    ]);

    $waitingBooking = createSubmittedBooking($owner, $fixture['showtime'], $fixture['regularSeat'], $fixture['paymentMethod'], [
        'booking_code' => 'CT-20261207-WTG1',
    ]);

    $rejectedBooking = Booking::factory()->create([
        'user_id' => $owner->id,
        'showtime_id' => $fixture['showtime']->id,
        'booking_code' => 'CT-20261207-REJ1',
        'status' => BookingStatus::Rejected,
        'rejection_reason' => 'Bukti transfer tidak terbaca jelas.',
        'verified_at' => now(),
    ]);

    // Another customer's booking must never leak into owner's Tickets list
    $otherBooking = Booking::factory()->confirmed()->create([
        'user_id' => $intruder->id,
        'showtime_id' => $fixture['showtime']->id,
        'booking_code' => 'CT-20261207-OTHR',
    ]);

    $this->actingAs($owner)
        ->get(route('tickets.index'))
        ->assertOk()
        ->assertInertia(fn (Assert $page): Assert => $page
            ->component('customer/Tickets')
            ->where('counts.active', 1)
            ->where('counts.pending', 2)
            ->where('counts.history', 1)
            ->where('counts.total', 4)
            ->where('activeTickets.0.booking_code', $confirmedBooking->booking_code)
            ->where('activeTickets.0.eticket_code', 'ETK-20261207-99A4')
            ->where('activeTickets.0.seats.0.seat_code', 'R8-S5')
            ->where('historyTickets.0.booking_code', $rejectedBooking->booking_code)
            ->where('historyTickets.0.rejection_reason', 'Bukti transfer tidak terbaca jelas.')
        );

    $this->actingAs($owner)
        ->get(route('tickets.show', $confirmedBooking))
        ->assertOk()
        ->assertInertia(fn (Assert $page): Assert => $page
            ->component('customer/TicketShow')
            ->where('booking.booking_code', $confirmedBooking->booking_code)
            ->where('eTicket.eticket_code', 'ETK-20261207-99A4')
            ->where('eTicket.movie_title', 'Ford v Ferrari')
            ->where('eTicket.cinema_name', 'Prospect Mall')
            ->where('eTicket.studio_name', 'Studio 1')
            ->where('eTicket.holder_name', 'Andi Pembeli')
            ->where('eTicket.seats.0', 'R8-S5')
        );

    $this->actingAs($owner)
        ->get(route('tickets.show', $rejectedBooking))
        ->assertOk()
        ->assertInertia(fn (Assert $page): Assert => $page
            ->component('customer/TicketShow')
            ->where('booking.status', 'rejected')
            ->where('booking.rejection_reason', 'Bukti transfer tidak terbaca jelas.')
            ->where('eTicket', null)
        );

    // Anti-IDOR: intruder and non-owner admin must receive 403 Forbidden on /tickets/{booking}
    $this->actingAs($intruder)->get(route('tickets.show', $confirmedBooking))->assertForbidden();
    $this->actingAs($admin)->get(route('tickets.show', $confirmedBooking))->assertForbidden();
    $this->actingAs($owner)->get(route('tickets.show', $otherBooking))->assertForbidden();
    $this->actingAs($owner)->get(route('tickets.show', $pendingBooking))->assertOk();
    $this->actingAs($owner)->get(route('tickets.show', $waitingBooking))->assertOk();
});
