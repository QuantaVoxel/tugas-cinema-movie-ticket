<?php

use App\Actions\Admin\GenerateStudioSeatsAction;
use App\Enums\BookingStatus;
use App\Enums\ShowtimeStatus;
use App\Http\Requests\Customer\StoreBookingRequest;
use App\Http\Requests\Customer\StorePaymentProofRequest;
use App\Models\Booking;
use App\Models\Cinema;
use App\Models\Movie;
use App\Models\Payment;
use App\Models\PaymentMethod;
use App\Models\Seat;
use App\Models\Showtime;
use App\Models\Studio;
use App\Models\User;
use Illuminate\Http\UploadedFile;
use Illuminate\Routing\Route as RoutingRoute;
use Illuminate\Support\Carbon;
use Illuminate\Support\Facades\Gate;
use Illuminate\Support\Facades\Storage;
use Inertia\Testing\AssertableInertia as Assert;

/**
 * @return array{cinema: Cinema, studio: Studio, movie: Movie, showtime: Showtime, seat: Seat, secondSeat: Seat, paymentMethod: PaymentMethod}
 */
function createAdminPermissionFixture(): array
{
    $cinema = Cinema::factory()->create([
        'name' => 'Prospect Mall',
        'city' => 'Jakarta Selatan',
        'timezone' => 'Asia/Jakarta',
        'is_active' => true,
    ]);

    $studio = Studio::factory()->create([
        'cinema_id' => $cinema->id,
        'name' => 'Studio 1',
        'r1_seats_per_side' => 8,
        'is_active' => true,
    ]);
    app(GenerateStudioSeatsAction::class)->handle($studio);

    $movie = Movie::factory()->nowPlaying()->create([
        'title' => 'Ford v Ferrari',
        'duration_minutes' => 122,
        'genres' => ['Action', 'Drama'],
    ]);

    $startsAt = Carbon::now('Asia/Jakarta')->startOfDay()->addDay()->setTime(19, 30)->utc();

    $showtime = Showtime::factory()->create([
        'movie_id' => $movie->id,
        'studio_id' => $studio->id,
        'show_date' => $startsAt->copy()->setTimezone('Asia/Jakarta')->toDateString(),
        'starts_at' => $startsAt,
        'ends_at' => $startsAt->copy()->addMinutes(137),
        'regular_price' => 50000,
        'vip_price' => 85000,
        'status' => ShowtimeStatus::Active,
    ]);

    $seat = Seat::query()->where('studio_id', $studio->id)->where('seat_code', 'R1-S1')->firstOrFail();
    $secondSeat = Seat::query()->where('studio_id', $studio->id)->where('seat_code', 'R1-S2')->firstOrFail();

    $paymentMethod = PaymentMethod::factory()->create([
        'name' => 'Transfer Bank BCA',
        'is_active' => true,
    ]);

    return compact('cinema', 'studio', 'movie', 'showtime', 'seat', 'secondSeat', 'paymentMethod');
}

it('forbids admin role from all customer transaction and ticket routes with 403', function (): void {
    Storage::fake('local');

    $fixture = createAdminPermissionFixture();
    $admin = User::factory()->admin()->create();
    $customer = User::factory()->customer()->create();

    $customerBooking = Booking::factory()->create([
        'user_id' => $customer->id,
        'showtime_id' => $fixture['showtime']->id,
        'status' => BookingStatus::PendingPayment,
        'expires_at' => now()->addMinutes(15),
    ]);

    // Even if a historical booking row belonged to the admin user, RBAC middleware + policy must block it
    $adminOwnedBooking = Booking::factory()->confirmed()->create([
        'user_id' => $admin->id,
        'showtime_id' => $fixture['showtime']->id,
    ]);

    $this->actingAs($admin)
        ->post(route('bookings.store'), [
            'showtime_id' => $fixture['showtime']->id,
            'seat_ids' => [$fixture['seat']->id],
        ])
        ->assertForbidden();

    $this->actingAs($admin)
        ->postJson(route('bookings.store'), [
            'showtime_id' => $fixture['showtime']->id,
            'seat_ids' => [$fixture['seat']->id],
        ])
        ->assertForbidden();

    expect(Booking::query()->where('user_id', $admin->id)->count())->toBe(1);

    $this->actingAs($admin)
        ->get(route('bookings.show', $customerBooking))
        ->assertForbidden();

    $this->actingAs($admin)
        ->get(route('bookings.show', $adminOwnedBooking))
        ->assertForbidden();

    $this->actingAs($admin)
        ->post(route('bookings.payment-proof.store', $customerBooking), [
            'payment_method_id' => $fixture['paymentMethod']->id,
            'proof' => UploadedFile::fake()->image('proof.png'),
        ])
        ->assertForbidden();

    $this->actingAs($admin)
        ->post(route('bookings.payment-proof.store', $adminOwnedBooking), [
            'payment_method_id' => $fixture['paymentMethod']->id,
            'proof' => UploadedFile::fake()->image('proof.png'),
        ])
        ->assertForbidden();

    $this->actingAs($admin)
        ->post(route('bookings.cancel', $customerBooking))
        ->assertForbidden();

    $this->actingAs($admin)
        ->post(route('bookings.cancel', $adminOwnedBooking))
        ->assertForbidden();

    expect($customerBooking->fresh()?->status)->toBe(BookingStatus::PendingPayment)
        ->and($adminOwnedBooking->fresh()?->status)->toBe(BookingStatus::Confirmed)
        ->and(Payment::query()->count())->toBe(0);

    $this->actingAs($admin)
        ->get(route('tickets.index'))
        ->assertForbidden();

    $this->actingAs($admin)
        ->get(route('tickets.show', $customerBooking))
        ->assertForbidden();

    $this->actingAs($admin)
        ->get(route('tickets.show', $adminOwnedBooking))
        ->assertForbidden();
});

it('enforces defense-in-depth authorization in FormRequests and BookingPolicy for admin vs customer', function (): void {
    $fixture = createAdminPermissionFixture();
    $admin = User::factory()->admin()->create();
    $customer = User::factory()->customer()->create();

    $adminBooking = Booking::factory()->create([
        'user_id' => $admin->id,
        'showtime_id' => $fixture['showtime']->id,
    ]);

    $adminStoreRequest = StoreBookingRequest::create(route('bookings.store', absolute: false), 'POST');
    $adminStoreRequest->setUserResolver(static fn (): User => $admin);
    expect($adminStoreRequest->authorize())->toBeFalse();

    $customerStoreRequest = StoreBookingRequest::create(route('bookings.store', absolute: false), 'POST');
    $customerStoreRequest->setUserResolver(static fn (): User => $customer);
    expect($customerStoreRequest->authorize())->toBeTrue();

    $route = new RoutingRoute('POST', 'bookings/{booking}/payment-proof', []);
    $proofRequest = StorePaymentProofRequest::create(
        route('bookings.payment-proof.store', $adminBooking, absolute: false),
        'POST',
    );
    $route->bind($proofRequest);
    $route->setParameter('booking', $adminBooking);
    $proofRequest->setRouteResolver(static fn (): RoutingRoute => $route);
    $proofRequest->setUserResolver(static fn (): User => $admin);
    expect($proofRequest->authorize())->toBeFalse();

    expect(Gate::forUser($admin)->allows('view', $adminBooking))->toBeFalse()
        ->and(Gate::forUser($admin)->allows('uploadProof', $adminBooking))->toBeFalse()
        ->and(Gate::forUser($admin)->allows('cancel', $adminBooking))->toBeFalse()
        ->and(Gate::forUser($admin)->allows('viewProofFile', $adminBooking))->toBeTrue();
});

it('keeps payment proof file streaming, admin panel, and read-only customer preview pages accessible to admin', function (): void {
    $this->withoutVite();
    Storage::fake('local');

    $fixture = createAdminPermissionFixture();
    $admin = User::factory()->admin()->create();
    $customer = User::factory()->customer()->create();

    $booking = Booking::factory()->waitingVerification()->create([
        'booking_code' => 'CT-20261209-ADM1',
        'user_id' => $customer->id,
        'showtime_id' => $fixture['showtime']->id,
    ]);

    $proofPath = Storage::disk('local')->putFileAs(
        'payment-proofs/2026-12',
        UploadedFile::fake()->image('transfer.png', 240, 240),
        '22222222-2222-2222-2222-222222222222.png',
    );

    Payment::factory()->create([
        'booking_id' => $booking->id,
        'payment_method_id' => $fixture['paymentMethod']->id,
        'proof_path' => $proofPath,
        'proof_mime' => 'image/png',
        'proof_size' => 1024,
    ]);

    // Admin can still view private proof file during FIFO verification
    $this->actingAs($admin)
        ->get(route('bookings.payment-proof.file', $booking))
        ->assertOk()
        ->assertHeader('X-Content-Type-Options', 'nosniff')
        ->assertHeader('Content-Type', 'image/png');

    // Admin panel routes work normally
    $this->actingAs($admin)->get(route('admin.dashboard'))->assertOk();
    $this->actingAs($admin)->get(route('admin.showtimes.index'))->assertOk();
    $this->actingAs($admin)->get(route('admin.verifications.index'))->assertOk();

    // Admin can browse customer pages in read-only preview mode
    $this->actingAs($admin)
        ->get(route('home'))
        ->assertOk()
        ->assertInertia(fn (Assert $page): Assert => $page
            ->component('customer/BookingHome')
            ->where('auth.user.role', 'admin')
            ->has('seatMap', 8)
        );

    $this->actingAs($admin)
        ->get(route('movies.index'))
        ->assertOk()
        ->assertInertia(fn (Assert $page): Assert => $page
            ->component('customer/Movies')
            ->where('auth.user.role', 'admin')
        );

    $this->actingAs($admin)
        ->get(route('movies.search'))
        ->assertOk()
        ->assertInertia(fn (Assert $page): Assert => $page
            ->component('customer/Search')
            ->where('auth.user.role', 'admin')
        );

    $this->actingAs($admin)
        ->get(route('locations.index'))
        ->assertOk()
        ->assertInertia(fn (Assert $page): Assert => $page
            ->component('customer/Locations')
            ->where('auth.user.role', 'admin')
        );

    $this->actingAs($admin)
        ->post(route('locations.select'), ['cinema_id' => $fixture['cinema']->id])
        ->assertRedirect(route('home'));

    $this->actingAs($admin)
        ->get(route('settings.edit'))
        ->assertOk();
});

it('allows customer role to complete full booking, upload proof, view tickets, and cancel pending booking', function (): void {
    $this->withoutVite();
    Storage::fake('local');

    $fixture = createAdminPermissionFixture();
    $customer = User::factory()->customer()->create();

    $this->actingAs($customer)
        ->post(route('bookings.store'), [
            'showtime_id' => $fixture['showtime']->id,
            'seat_ids' => [$fixture['seat']->id],
        ])
        ->assertRedirect();

    $booking = Booking::query()->where('user_id', $customer->id)->firstOrFail();

    $this->actingAs($customer)
        ->get(route('bookings.show', $booking))
        ->assertOk()
        ->assertInertia(fn (Assert $page): Assert => $page
            ->component('customer/BookingPayment')
            ->where('booking.id', $booking->id)
        );

    $this->actingAs($customer)
        ->get(route('tickets.index'))
        ->assertOk()
        ->assertInertia(fn (Assert $page): Assert => $page
            ->component('customer/Tickets')
            ->where('counts.pending', 1)
        );

    $this->actingAs($customer)
        ->get(route('tickets.show', $booking))
        ->assertOk();

    $this->actingAs($customer)
        ->post(route('bookings.cancel', $booking))
        ->assertRedirect(route('bookings.show', $booking));

    expect($booking->fresh()?->status)->toBe(BookingStatus::Cancelled);

    // Second booking for payment proof upload flow
    $this->actingAs($customer)
        ->post(route('bookings.store'), [
            'showtime_id' => $fixture['showtime']->id,
            'seat_ids' => [$fixture['secondSeat']->id],
        ])
        ->assertRedirect();

    $secondBooking = Booking::query()
        ->where('user_id', $customer->id)
        ->whereKeyNot($booking->id)
        ->firstOrFail();

    $this->actingAs($customer)
        ->post(route('bookings.payment-proof.store', $secondBooking), [
            'payment_method_id' => $fixture['paymentMethod']->id,
            'proof' => UploadedFile::fake()->image('receipt.png', 300, 300),
            'sender_name' => 'Budi Santoso',
        ])
        ->assertRedirect(route('bookings.show', $secondBooking));

    expect($secondBooking->fresh()?->status)->toBe(BookingStatus::WaitingVerification);
});
