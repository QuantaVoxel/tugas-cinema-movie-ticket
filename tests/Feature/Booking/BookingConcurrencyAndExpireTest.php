<?php

use App\Actions\Admin\GenerateStudioSeatsAction;
use App\Actions\Booking\SubmitPaymentProofAction;
use App\Enums\BookingStatus;
use App\Enums\PaymentMethodType;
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
use Illuminate\Console\Scheduling\Schedule;
use Illuminate\Database\QueryException;
use Illuminate\Http\UploadedFile;
use Illuminate\Support\Facades\Gate;
use Illuminate\Support\Facades\Log;
use Illuminate\Support\Facades\Storage;
use Inertia\Testing\AssertableInertia as Assert;
use Psr\Log\LoggerInterface;

/**
 * @return array{cinema: Cinema, studio: Studio, movie: Movie, showtime: Showtime, regularSeat: Seat, secondRegularSeat: Seat, vipSeat: Seat}
 */
function createBookingFixture(array $showtimeOverrides = []): array
{
    $cinema = Cinema::factory()->create(['name' => 'Prospect Mall', 'city' => 'Jakarta Selatan']);
    $studio = Studio::factory()->create(['cinema_id' => $cinema->id, 'name' => 'Studio 1']);
    app(GenerateStudioSeatsAction::class)->handle($studio);

    $movie = Movie::factory()->nowPlaying()->create([
        'title' => 'Ford v Ferrari',
        'duration_minutes' => 152,
        'synopsis' => 'Kisah perancang mobil dan pembalap legendaris.',
        'poster_path' => 'movies/posters/ford-v-ferrari.jpg',
    ]);

    $showtime = Showtime::factory()->create([
        'movie_id' => $movie->id,
        'studio_id' => $studio->id,
        'regular_price' => 50000,
        'vip_price' => 85000,
        'status' => ShowtimeStatus::Active,
        ...$showtimeOverrides,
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

    return compact('cinema', 'studio', 'movie', 'showtime', 'regularSeat', 'secondRegularSeat', 'vipSeat');
}

it('requires authentication and validates booking payload, max seats, studio ownership, and showtime eligibility', function (): void {
    $this->freezeTime();

    $fixture = createBookingFixture();
    $otherStudio = Studio::factory()->create(['cinema_id' => $fixture['cinema']->id]);
    $foreignSeat = Seat::factory()->create(['studio_id' => $otherStudio->id, 'seat_code' => 'R1-S1']);
    $customer = User::factory()->customer()->create();

    $this->post(route('bookings.store'), [
        'showtime_id' => $fixture['showtime']->id,
        'seat_ids' => [$fixture['regularSeat']->id],
    ])->assertRedirect(route('login'));

    $this->postJson(route('bookings.store'), [
        'showtime_id' => $fixture['showtime']->id,
        'seat_ids' => [$fixture['regularSeat']->id],
    ])->assertUnauthorized();

    $this->actingAs($customer)
        ->post(route('bookings.store'), [])
        ->assertSessionHasErrors(['showtime_id', 'seat_ids']);

    $sevenSeats = Seat::query()
        ->where('studio_id', $fixture['studio']->id)
        ->limit(7)
        ->pluck('id')
        ->all();

    $this->actingAs($customer)
        ->post(route('bookings.store'), [
            'showtime_id' => $fixture['showtime']->id,
            'seat_ids' => $sevenSeats,
        ])
        ->assertSessionHasErrors('seat_ids');

    $this->actingAs($customer)
        ->post(route('bookings.store'), [
            'showtime_id' => $fixture['showtime']->id,
            'seat_ids' => [$fixture['regularSeat']->id, $fixture['regularSeat']->id],
        ])
        ->assertSessionHasErrors('seat_ids.1');

    $this->actingAs($customer)
        ->post(route('bookings.store'), [
            'showtime_id' => $fixture['showtime']->id,
            'seat_ids' => [$foreignSeat->id],
        ])
        ->assertSessionHasErrors('seat_ids');

    $cancelledShowtime = Showtime::factory()->cancelled()->create([
        'movie_id' => $fixture['movie']->id,
        'studio_id' => $fixture['studio']->id,
    ]);

    $this->actingAs($customer)
        ->post(route('bookings.store'), [
            'showtime_id' => $cancelledShowtime->id,
            'seat_ids' => [$fixture['regularSeat']->id],
        ])
        ->assertSessionHasErrors('showtime_id');

    $pastShowtime = Showtime::factory()->create([
        'movie_id' => $fixture['movie']->id,
        'studio_id' => $fixture['studio']->id,
        'starts_at' => now()->subMinute(),
        'ends_at' => now()->addHours(2),
    ]);

    $this->actingAs($customer)
        ->post(route('bookings.store'), [
            'showtime_id' => $pastShowtime->id,
            'seat_ids' => [$fixture['regularSeat']->id],
        ])
        ->assertSessionHasErrors('showtime_id');
});

it('creates an atomic pending booking with 15-minute reserved hold, price snapshots, and rejects concurrent double-booking', function (): void {
    $this->travelTo(now()->startOfSecond());
    $logger = Mockery::mock(LoggerInterface::class);
    $logger->shouldReceive('info')->once();
    $logger->shouldReceive('warning')->twice();
    Log::shouldReceive('channel')->with('stack')->andReturn($logger);

    $fixture = createBookingFixture();
    $firstCustomer = User::factory()->customer()->create();
    $secondCustomer = User::factory()->customer()->create();

    $response = $this->actingAs($firstCustomer)
        ->post(route('bookings.store'), [
            'showtime_id' => $fixture['showtime']->id,
            'seat_ids' => [$fixture['regularSeat']->id, $fixture['vipSeat']->id],
        ]);

    $booking = Booking::query()->where('user_id', $firstCustomer->id)->firstOrFail();

    $response->assertRedirect(route('bookings.show', $booking))
        ->assertSessionHas('success');

    expect($booking->status)->toBe(BookingStatus::PendingPayment)
        ->and($booking->seat_count)->toBe(2)
        ->and($booking->total_amount)->toBe(135000)
        ->and($booking->currency)->toBe('IDR')
        ->and($booking->booking_code)->toMatch('/^CT-\d{8}-[A-Z0-9]{4}$/')
        ->and($booking->expires_at?->equalTo(now()->addMinutes(15)))->toBeTrue();

    $lockedSeats = $booking->bookingSeats()->orderBy('seat_code')->get();
    expect($lockedSeats)->toHaveCount(2)
        ->and($lockedSeats[0]->seat_code)->toBe('R4-S6')
        ->and($lockedSeats[0]->unit_price)->toBe(50000)
        ->and($lockedSeats[0]->lock_status)->toBe(SeatLockStatus::Reserved)
        ->and($lockedSeats[0]->is_active)->toBe(1)
        ->and($lockedSeats[1]->seat_code)->toBe('R8-S5')
        ->and($lockedSeats[1]->unit_price)->toBe(85000)
        ->and($lockedSeats[1]->lock_status)->toBe(SeatLockStatus::Reserved)
        ->and($lockedSeats[1]->is_active)->toBe(1);

    // Price updates after checkout must not mutate existing booking snapshot
    $fixture['showtime']->update([
        'regular_price' => 99000,
        'vip_price' => 150000,
    ]);
    expect($booking->fresh()?->total_amount)->toBe(135000);

    // Second customer trying to book overlapping seat gets HTTP 422 JSON or validation error
    $this->actingAs($secondCustomer)
        ->postJson(route('bookings.store'), [
            'showtime_id' => $fixture['showtime']->id,
            'seat_ids' => [$fixture['regularSeat']->id, $fixture['secondRegularSeat']->id],
        ])
        ->assertUnprocessable()
        ->assertJsonPath('unavailable_seats.0', 'R4-S6')
        ->assertJsonValidationErrors(['seat_ids']);

    $this->actingAs($secondCustomer)
        ->post(route('bookings.store'), [
            'showtime_id' => $fixture['showtime']->id,
            'seat_ids' => [$fixture['vipSeat']->id],
        ])
        ->assertSessionHasErrors('seat_ids')
        ->assertSessionHas('error');

    expect(Booking::query()->count())->toBe(1);

    // Database unique constraint booking_seats_active_lock_unique enforces layer-3 protection
    $manualBooking = Booking::factory()->create([
        'user_id' => $secondCustomer->id,
        'showtime_id' => $fixture['showtime']->id,
    ]);

    expect(fn () => BookingSeat::query()->create([
        'booking_id' => $manualBooking->id,
        'showtime_id' => $fixture['showtime']->id,
        'seat_id' => $fixture['regularSeat']->id,
        'seat_code' => $fixture['regularSeat']->seat_code,
        'seat_type' => $fixture['regularSeat']->seat_type,
        'unit_price' => 50000,
        'lock_status' => SeatLockStatus::Reserved,
        'is_active' => 1,
    ]))->toThrow(QueryException::class);
});

it('renders BookingPayment page with only active payment methods and uploads payment proof to private local disk', function (): void {
    $this->withoutVite();
    $this->freezeTime();
    Storage::fake('local');
    Storage::fake('public');

    $fixture = createBookingFixture();
    $customer = User::factory()->customer()->create();

    $activeBank = PaymentMethod::factory()->create([
        'name' => 'Bank BCA',
        'type' => PaymentMethodType::BankTransfer,
        'is_active' => true,
        'sort_order' => 1,
    ]);
    $activeQris = PaymentMethod::factory()->qris()->create([
        'name' => 'QRIS Cinema',
        'is_active' => true,
        'sort_order' => 2,
    ]);
    $inactiveMethod = PaymentMethod::factory()->create([
        'name' => 'Bank Nonaktif',
        'is_active' => false,
        'sort_order' => 3,
    ]);

    $this->actingAs($customer)
        ->post(route('bookings.store'), [
            'showtime_id' => $fixture['showtime']->id,
            'seat_ids' => [$fixture['regularSeat']->id],
        ])
        ->assertRedirect();

    $booking = Booking::query()->where('user_id', $customer->id)->firstOrFail();

    $this->actingAs($customer)
        ->get(route('bookings.show', $booking))
        ->assertOk()
        ->assertInertia(fn (Assert $page): Assert => $page
            ->component('customer/BookingPayment')
            ->where('booking.id', $booking->id)
            ->where('booking.booking_code', $booking->booking_code)
            ->where('booking.status', 'pending_payment')
            ->has('booking.seats', 1)
            ->has('paymentMethods', 2)
            ->where('paymentMethods.0.id', $activeBank->id)
            ->where('paymentMethods.1.id', $activeQris->id)
        );

    // Reject inactive payment method, invalid file extension/MIME, and oversized file (> 5 MB)
    $this->actingAs($customer)
        ->postJson(route('bookings.payment-proof.store', $booking), [
            'payment_method_id' => $inactiveMethod->id,
            'proof' => UploadedFile::fake()->image('proof.png', 400, 400),
        ])
        ->assertUnprocessable()
        ->assertJsonValidationErrors('payment_method_id');

    $this->actingAs($customer)
        ->postJson(route('bookings.payment-proof.store', $booking), [
            'payment_method_id' => $activeBank->id,
            'proof' => UploadedFile::fake()->create('exploit.php', 10, 'text/x-php'),
        ])
        ->assertUnprocessable()
        ->assertJsonValidationErrors('proof');

    $this->actingAs($customer)
        ->postJson(route('bookings.payment-proof.store', $booking), [
            'payment_method_id' => $activeBank->id,
            'proof' => UploadedFile::fake()->image('huge.jpg', 1000, 1000)->size(5121),
        ])
        ->assertUnprocessable()
        ->assertJsonValidationErrors('proof');

    // Valid upload before expires_at transitions booking to waiting_verification
    $proofFile = UploadedFile::fake()->image('receipt.png', 600, 900)->size(450);

    $this->actingAs($customer)
        ->post(route('bookings.payment-proof.store', $booking), [
            'payment_method_id' => $activeBank->id,
            'proof' => $proofFile,
            'sender_name' => 'Budi Santoso',
            'customer_note' => 'Transfer via BCA Mobile',
        ])
        ->assertRedirect(route('bookings.show', $booking))
        ->assertSessionHas('success');

    $booking->refresh();
    $payment = Payment::query()->where('booking_id', $booking->id)->firstOrFail();

    expect($booking->status)->toBe(BookingStatus::WaitingVerification)
        ->and($booking->submitted_at)->not->toBeNull()
        ->and($payment->status)->toBe(PaymentVerificationStatus::Pending)
        ->and($payment->amount)->toBe(50000)
        ->and($payment->sender_name)->toBe('Budi Santoso')
        ->and($payment->customer_note)->toBe('Transfer via BCA Mobile')
        ->and($payment->payment_method_snapshot['name'])->toBe('Bank BCA')
        ->and($payment->payment_method_snapshot['account_number'])->toBe($activeBank->account_number)
        ->and($payment->proof_path)->toMatch('/^payment-proofs\/\d{4}-\d{2}\/[0-9a-f-]+\.png$/');

    Storage::disk('local')->assertExists($payment->proof_path);
    Storage::disk('public')->assertMissing($payment->proof_path);

    // Re-uploading when already waiting_verification must be rejected
    $this->actingAs($customer)
        ->postJson(route('bookings.payment-proof.store', $booking), [
            'payment_method_id' => $activeBank->id,
            'proof' => UploadedFile::fake()->image('second.png', 300, 300),
        ])
        ->assertUnprocessable()
        ->assertJsonValidationErrors('proof');
});

it('rejects payment proof upload after expires_at with 422 without leaving files on disk', function (): void {
    $this->freezeTime();
    Storage::fake('local');

    $fixture = createBookingFixture();
    $customer = User::factory()->customer()->create();
    $method = PaymentMethod::factory()->create(['is_active' => true]);

    $this->actingAs($customer)->post(route('bookings.store'), [
        'showtime_id' => $fixture['showtime']->id,
        'seat_ids' => [$fixture['regularSeat']->id],
    ]);

    $booking = Booking::query()->where('user_id', $customer->id)->firstOrFail();

    $this->travel(16)->minutes();

    $this->actingAs($customer)
        ->postJson(route('bookings.payment-proof.store', $booking), [
            'payment_method_id' => $method->id,
            'proof' => UploadedFile::fake()->create('receipt.pdf', 200, 'application/pdf'),
        ])
        ->assertUnprocessable()
        ->assertJsonValidationErrors('proof');

    expect($booking->fresh()?->status)->toBe(BookingStatus::PendingPayment)
        ->and(Payment::query()->where('booking_id', $booking->id)->count())->toBe(0)
        ->and(Storage::disk('local')->allFiles())->toBe([]);
});

it('allows customer to cancel pending booking and enables immediate rebooking of released seats', function (): void {
    $this->freezeTime();

    $fixture = createBookingFixture();
    $firstCustomer = User::factory()->customer()->create();
    $secondCustomer = User::factory()->customer()->create();

    $this->actingAs($firstCustomer)->post(route('bookings.store'), [
        'showtime_id' => $fixture['showtime']->id,
        'seat_ids' => [$fixture['regularSeat']->id],
    ]);

    $booking = Booking::query()->where('user_id', $firstCustomer->id)->firstOrFail();

    $this->actingAs($firstCustomer)
        ->post(route('bookings.cancel', $booking))
        ->assertRedirect(route('bookings.show', $booking))
        ->assertSessionHas('success');

    $booking->refresh();
    $releasedSeat = BookingSeat::query()->where('booking_id', $booking->id)->firstOrFail();

    expect($booking->status)->toBe(BookingStatus::Cancelled)
        ->and($booking->cancelled_at)->not->toBeNull()
        ->and($releasedSeat->lock_status)->toBe(SeatLockStatus::Released)
        ->and($releasedSeat->is_active)->toBeNull();

    // Another customer can immediately re-book the released seat
    $this->actingAs($secondCustomer)
        ->post(route('bookings.store'), [
            'showtime_id' => $fixture['showtime']->id,
            'seat_ids' => [$fixture['regularSeat']->id],
        ])
        ->assertRedirect();

    $newBooking = Booking::query()->where('user_id', $secondCustomer->id)->firstOrFail();
    expect($newBooking->status)->toBe(BookingStatus::PendingPayment)
        ->and(BookingSeat::query()->where('showtime_id', $fixture['showtime']->id)->where('seat_id', $fixture['regularSeat']->id)->count())->toBe(2);
});

it('expires only unpaid pending bookings past expires_at, excludes waiting_verification, and registers schedule everyMinute', function (): void {
    $this->freezeTime();

    $fixture = createBookingFixture();
    $customer = User::factory()->customer()->create();
    $otherCustomer = User::factory()->customer()->create();

    $thirdSeat = Seat::query()
        ->where('studio_id', $fixture['studio']->id)
        ->where('seat_code', 'R5-S1')
        ->firstOrFail();

    // 1. Expired pending_payment -> MUST expire & release seat (is_active = NULL)
    $expiredPending = Booking::factory()->create([
        'user_id' => $customer->id,
        'showtime_id' => $fixture['showtime']->id,
        'status' => BookingStatus::PendingPayment,
        'expires_at' => now()->subMinute(),
    ]);
    $expiredSeat = BookingSeat::factory()->create([
        'booking_id' => $expiredPending->id,
        'showtime_id' => $fixture['showtime']->id,
        'seat_id' => $fixture['regularSeat']->id,
        'seat_code' => $fixture['regularSeat']->seat_code,
        'lock_status' => SeatLockStatus::Reserved,
        'is_active' => 1,
    ]);

    // 2. Active pending_payment (not yet expired) -> MUST NOT expire
    $activePending = Booking::factory()->create([
        'user_id' => $customer->id,
        'showtime_id' => $fixture['showtime']->id,
        'status' => BookingStatus::PendingPayment,
        'expires_at' => now()->addMinutes(5),
    ]);
    $activeSeat = BookingSeat::factory()->create([
        'booking_id' => $activePending->id,
        'showtime_id' => $fixture['showtime']->id,
        'seat_id' => $fixture['secondRegularSeat']->id,
        'seat_code' => $fixture['secondRegularSeat']->seat_code,
        'lock_status' => SeatLockStatus::Reserved,
        'is_active' => 1,
    ]);

    // 3. waiting_verification past expires_at -> MUST BE ABSOLUTELY EXCLUDED
    $waitingBooking = Booking::factory()->waitingVerification()->create([
        'user_id' => $customer->id,
        'showtime_id' => $fixture['showtime']->id,
        'expires_at' => now()->subHour(),
        'submitted_at' => now()->subMinutes(65),
    ]);
    $waitingSeat = BookingSeat::factory()->create([
        'booking_id' => $waitingBooking->id,
        'showtime_id' => $fixture['showtime']->id,
        'seat_id' => $fixture['vipSeat']->id,
        'seat_code' => $fixture['vipSeat']->seat_code,
        'lock_status' => SeatLockStatus::Reserved,
        'is_active' => 1,
    ]);

    // 4. confirmed past expires_at -> untouched
    $confirmedBooking = Booking::factory()->confirmed()->create([
        'user_id' => $customer->id,
        'showtime_id' => $fixture['showtime']->id,
        'expires_at' => now()->subDays(1),
    ]);
    $confirmedSeat = BookingSeat::factory()->buyout()->create([
        'booking_id' => $confirmedBooking->id,
        'showtime_id' => $fixture['showtime']->id,
        'seat_id' => $thirdSeat->id,
        'seat_code' => $thirdSeat->seat_code,
    ]);

    $this->artisan('bookings:expire-pending')
        ->expectsOutput('Expired 1 pending booking(s).')
        ->assertExitCode(0);

    expect($expiredPending->fresh()?->status)->toBe(BookingStatus::Expired)
        ->and($expiredSeat->fresh()?->lock_status)->toBe(SeatLockStatus::Released)
        ->and($expiredSeat->fresh()?->is_active)->toBeNull()
        ->and($activePending->fresh()?->status)->toBe(BookingStatus::PendingPayment)
        ->and($activeSeat->fresh()?->is_active)->toBe(1)
        ->and($waitingBooking->fresh()?->status)->toBe(BookingStatus::WaitingVerification)
        ->and($waitingSeat->fresh()?->lock_status)->toBe(SeatLockStatus::Reserved)
        ->and($waitingSeat->fresh()?->is_active)->toBe(1)
        ->and($confirmedBooking->fresh()?->status)->toBe(BookingStatus::Confirmed)
        ->and($confirmedSeat->fresh()?->lock_status)->toBe(SeatLockStatus::Buyout)
        ->and($confirmedSeat->fresh()?->is_active)->toBe(1);

    // Released seat from expired booking can now be booked again
    $this->actingAs($otherCustomer)
        ->post(route('bookings.store'), [
            'showtime_id' => $fixture['showtime']->id,
            'seat_ids' => [$fixture['regularSeat']->id],
        ])
        ->assertRedirect();

    // Idempotent second run expires nothing else
    $this->artisan('bookings:expire-pending')
        ->expectsOutput('Expired 0 pending booking(s).')
        ->assertExitCode(0);

    // Verify scheduled task configuration in routes/console.php
    $events = app(Schedule::class)->events();
    $expireEvent = collect($events)->first(
        fn ($event): bool => str_contains((string) $event->command, 'bookings:expire-pending')
    );

    expect($expireEvent)->not->toBeNull()
        ->and($expireEvent?->expression)->toBe('* * * * *')
        ->and($expireEvent?->withoutOverlapping)->toBeTrue();
});

it('enforces BookingPolicy anti-IDOR rules and streams private proof files with nosniff and private no-store headers', function (): void {
    Storage::fake('local');

    $fixture = createBookingFixture();
    $owner = User::factory()->customer()->create();
    $intruder = User::factory()->customer()->create();
    $admin = User::factory()->admin()->create();
    $method = PaymentMethod::factory()->create(['is_active' => true]);

    $booking = Booking::factory()->waitingVerification()->create([
        'booking_code' => 'CT-20261207-SAFE',
        'user_id' => $owner->id,
        'showtime_id' => $fixture['showtime']->id,
    ]);

    $storedPath = Storage::disk('local')->putFileAs(
        'payment-proofs/2026-12',
        UploadedFile::fake()->image('proof.png', 300, 300),
        '11111111-1111-1111-1111-111111111111.png',
    );

    Payment::factory()->create([
        'booking_id' => $booking->id,
        'payment_method_id' => $method->id,
        'proof_path' => $storedPath,
        'proof_mime' => 'image/png',
        'proof_size' => 2048,
    ]);

    // Policy matrix
    expect(Gate::forUser($owner)->allows('view', $booking))->toBeTrue()
        ->and(Gate::forUser($owner)->allows('uploadProof', $booking))->toBeTrue()
        ->and(Gate::forUser($owner)->allows('cancel', $booking))->toBeTrue()
        ->and(Gate::forUser($owner)->allows('viewProofFile', $booking))->toBeTrue()
        ->and(Gate::forUser($intruder)->allows('view', $booking))->toBeFalse()
        ->and(Gate::forUser($intruder)->allows('uploadProof', $booking))->toBeFalse()
        ->and(Gate::forUser($intruder)->allows('cancel', $booking))->toBeFalse()
        ->and(Gate::forUser($intruder)->allows('viewProofFile', $booking))->toBeFalse()
        ->and(Gate::forUser($admin)->allows('viewProofFile', $booking))->toBeTrue()
        ->and(Gate::forUser($admin)->allows('uploadProof', $booking))->toBeFalse()
        ->and(Gate::forUser($admin)->allows('cancel', $booking))->toBeFalse();

    // Guest is redirected to login
    $this->get(route('bookings.payment-proof.file', $booking))->assertRedirect(route('login'));

    // Intruder gets 403 across all booking endpoints (anti-IDOR)
    $this->actingAs($intruder)->get(route('bookings.show', $booking))->assertForbidden();
    $this->actingAs($intruder)->post(route('bookings.payment-proof.store', $booking), [
        'payment_method_id' => $method->id,
        'proof' => UploadedFile::fake()->image('hack.png'),
    ])->assertForbidden();
    $this->actingAs($intruder)->post(route('bookings.cancel', $booking))->assertForbidden();
    $this->actingAs($intruder)->get(route('bookings.payment-proof.file', $booking))->assertForbidden();

    // Owner and Admin can stream private proof file with strict security headers
    foreach ([$owner, $admin] as $authorizedUser) {
        $response = $this->actingAs($authorizedUser)
            ->get(route('bookings.payment-proof.file', $booking));

        $response->assertOk()
            ->assertHeader('X-Content-Type-Options', 'nosniff')
            ->assertHeader('Content-Type', 'image/png');

        $cacheControl = (string) $response->headers->get('Cache-Control');
        expect($cacheControl)->toContain('private')
            ->and($cacheControl)->toContain('no-store')
            ->and((string) $response->headers->get('Content-Disposition'))
            ->toBe('inline; filename="proof-CT-20261207-SAFE.png"');
    }
});

it('deletes uploaded proof file from private local disk if database transaction fails during submission', function (): void {
    Storage::fake('local');

    $fixture = createBookingFixture();
    $customer = User::factory()->customer()->create();
    $method = PaymentMethod::factory()->create(['is_active' => true]);

    $booking = Booking::factory()->create([
        'user_id' => $customer->id,
        'showtime_id' => $fixture['showtime']->id,
        'status' => BookingStatus::PendingPayment,
        'expires_at' => now()->addMinutes(10),
    ]);

    Booking::updating(function (): void {
        throw new RuntimeException('Simulated DB failure during booking status update');
    });

    try {
        expect(fn () => app(SubmitPaymentProofAction::class)->handle(
            booking: $booking,
            paymentMethod: $method,
            proofFile: UploadedFile::fake()->image('proof.png', 300, 300),
        ))->toThrow(RuntimeException::class, 'Simulated DB failure during booking status update');
    } finally {
        Booking::flushEventListeners();
    }

    expect($booking->fresh()?->status)->toBe(BookingStatus::PendingPayment)
        ->and(Payment::query()->where('booking_id', $booking->id)->count())->toBe(0)
        ->and(Storage::disk('local')->allFiles())->toBe([]);
});
