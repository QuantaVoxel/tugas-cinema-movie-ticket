<?php

use App\Actions\Admin\GenerateStudioSeatsAction;
use App\Enums\BookingStatus;
use App\Enums\MovieSource;
use App\Enums\MovieStatus;
use App\Enums\PaymentMethodType;
use App\Enums\PaymentVerificationStatus;
use App\Enums\SeatLockStatus;
use App\Enums\ShowtimeStatus;
use App\Enums\UserRole;
use App\Models\Booking;
use App\Models\BookingSeat;
use App\Models\Cinema;
use App\Models\Movie;
use App\Models\MovieCast;
use App\Models\Payment;
use App\Models\PaymentMethod;
use App\Models\Seat;
use App\Models\Showtime;
use App\Models\Studio;
use App\Models\User;
use Illuminate\Http\UploadedFile;
use Illuminate\Routing\Route as RoutingRoute;
use Illuminate\Support\Carbon;
use Illuminate\Support\Facades\Cache;
use Illuminate\Support\Facades\Http;
use Illuminate\Support\Facades\Route;
use Illuminate\Support\Facades\Storage;
use Inertia\Testing\AssertableInertia as Assert;

beforeEach(function (): void {
    $this->withoutVite();
});

/**
 * @return array{
 *     admin: User,
 *     cinema: Cinema,
 *     studio: Studio,
 *     movie: Movie,
 *     showtime: Showtime,
 *     regularSeat: Seat,
 *     secondRegularSeat: Seat,
 *     vipSeat: Seat,
 *     activeBank: PaymentMethod,
 *     activeQris: PaymentMethod,
 *     inactiveMethod: PaymentMethod
 * }
 */
function createE2eCinemaFixture(): array
{
    $admin = User::factory()->admin()->create([
        'name' => 'Cinema Admin',
        'email' => 'e2e-admin@cinematicket.test',
    ]);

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
        'synopsis' => 'Kisah Carroll Shelby dan Ken Miles membangun mobil balap Ford.',
        'poster_path' => 'movies/posters/ford-v-ferrari.jpg',
        'trailer_youtube_id' => 'zyYgDtY2AMY',
        'created_by' => $admin->id,
    ]);

    MovieCast::factory()->create([
        'movie_id' => $movie->id,
        'actor_name' => 'Christian Bale',
        'role_name' => 'Ken Miles',
        'sort_order' => 0,
    ]);

    $localShowStart = Carbon::now($cinema->timezone)->startOfDay()->addDay()->setTime(19, 45);

    $showtime = Showtime::factory()->create([
        'movie_id' => $movie->id,
        'studio_id' => $studio->id,
        'show_date' => $localShowStart->toDateString(),
        'starts_at' => $localShowStart->copy()->utc(),
        'ends_at' => $localShowStart->copy()->utc()->addMinutes(137),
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

    return compact(
        'admin',
        'cinema',
        'studio',
        'movie',
        'showtime',
        'regularSeat',
        'secondRegularSeat',
        'vipSeat',
        'activeBank',
        'activeQris',
        'inactiveMethod',
    );
}

it('completes the full MVP workflow from guest registration and checkout to admin approval and e-ticket issuance', function (): void {
    Storage::fake('local');
    Storage::fake('public');
    $this->travelTo(Carbon::create(2026, 12, 7, 10, 0, 0, 'Asia/Jakarta')->utc());

    Http::preventStrayRequests();
    Http::fake(static fn () => throw new RuntimeException('Customer pages must remain 100% local.'));

    $fixture = createE2eCinemaFixture();

    // 1. Guest browses local pages and is redirected when attempting checkout
    $this->get(route('movies.index'))->assertOk();
    $this->get(route('movies.search', ['q' => 'Ford']))->assertOk();
    $this->get(route('locations.index'))->assertOk();
    $this->get(route('home'))->assertOk();
    $this->post(route('bookings.store'), [
        'showtime_id' => $fixture['showtime']->id,
        'seat_ids' => [$fixture['regularSeat']->id],
    ])->assertRedirect(route('login'));

    // 2. Guest registers -> canonical 'customer' role
    $this->post(route('register.store'), [
        'name' => 'Siti Rahmawati',
        'email' => 'siti.e2e@example.com',
        'phone' => '081234567899',
        'password' => 'secret-pass-123',
        'password_confirmation' => 'secret-pass-123',
    ])->assertRedirect(route('home'));

    $customer = User::query()->where('email', 'siti.e2e@example.com')->firstOrFail();
    expect($customer->role)->toBe(UserRole::Customer)
        ->and($customer->role->value)->toBe('customer');

    // 3. Customer picks location and schedule on BookingHome
    $this->actingAs($customer)
        ->post(route('locations.select'), [
            'cinema_id' => $fixture['cinema']->id,
        ])
        ->assertRedirect(route('home'))
        ->assertSessionHas('active_cinema_id', $fixture['cinema']->id);

    $this->actingAs($customer)
        ->get(route('home', [
            'cinema' => $fixture['cinema']->id,
            'movie' => $fixture['movie']->id,
            'date' => $fixture['showtime']->show_date->toDateString(),
            'showtime' => $fixture['showtime']->id,
        ]))
        ->assertOk()
        ->assertInertia(fn (Assert $page): Assert => $page
            ->component('customer/BookingHome')
            ->where('activeCinema.id', $fixture['cinema']->id)
            ->where('activeShowtime.id', $fixture['showtime']->id)
            ->has('dateChips', 9)
            ->has('seatMap', 8)
            ->where('seatMap.3.left.5.id', 'R4-S6')
            ->where('seatMap.3.left.5.state', 'available')
            ->where('seatMap.7.right.0.id', 'R8-S5')
            ->where('seatMap.7.right.0.state', 'available')
        );

    // 4. Checkout creates pending_payment with 15-minute RESERVED hold
    $this->actingAs($customer)
        ->post(route('bookings.store'), [
            'showtime_id' => $fixture['showtime']->id,
            'seat_ids' => [$fixture['regularSeat']->id, $fixture['vipSeat']->id],
        ])
        ->assertRedirect();

    $booking = Booking::query()->where('user_id', $customer->id)->firstOrFail();
    expect($booking->status)->toBe(BookingStatus::PendingPayment)
        ->and($booking->total_amount)->toBe(135000)
        ->and($booking->expires_at?->equalTo(now()->addMinutes(15)))->toBeTrue();

    $heldSeats = BookingSeat::query()->where('booking_id', $booking->id)->orderBy('seat_code')->get();
    expect($heldSeats)->toHaveCount(2)
        ->and($heldSeats[0]->lock_status)->toBe(SeatLockStatus::Reserved)
        ->and($heldSeats[0]->is_active)->toBe(1)
        ->and($heldSeats[1]->lock_status)->toBe(SeatLockStatus::Reserved)
        ->and($heldSeats[1]->is_active)->toBe(1);

    // Unpaid stale booking for another seat to verify scheduler expires only pending_payment
    $otherCustomer = User::factory()->customer()->create();
    $this->actingAs($otherCustomer)
        ->post(route('bookings.store'), [
            'showtime_id' => $fixture['showtime']->id,
            'seat_ids' => [$fixture['secondRegularSeat']->id],
        ])
        ->assertRedirect();
    $staleBooking = Booking::query()->where('user_id', $otherCustomer->id)->firstOrFail();

    // Concurrent booking of already-held seat fails
    $this->actingAs($otherCustomer)
        ->postJson(route('bookings.store'), [
            'showtime_id' => $fixture['showtime']->id,
            'seat_ids' => [$fixture['regularSeat']->id],
        ])
        ->assertUnprocessable()
        ->assertJsonPath('unavailable_seats.0', 'R4-S6');

    // 5. Customer views BookingPayment (only active methods) & uploads private proof -> waiting_verification
    $this->actingAs($customer)
        ->get(route('bookings.show', $booking))
        ->assertOk()
        ->assertInertia(fn (Assert $page): Assert => $page
            ->component('customer/BookingPayment')
            ->has('paymentMethods', 2)
            ->where('paymentMethods.0.id', $fixture['activeBank']->id)
            ->where('paymentMethods.1.id', $fixture['activeQris']->id)
        );

    $this->actingAs($customer)
        ->post(route('bookings.payment-proof.store', $booking), [
            'payment_method_id' => $fixture['activeBank']->id,
            'proof' => UploadedFile::fake()->image('transfer-proof.png', 640, 960),
            'sender_name' => 'Siti Rahmawati',
            'customer_note' => 'Transfer BCA lunas',
        ])
        ->assertRedirect(route('bookings.show', $booking));

    $booking->refresh();
    $payment = Payment::query()->where('booking_id', $booking->id)->firstOrFail();

    expect($booking->status)->toBe(BookingStatus::WaitingVerification)
        ->and($booking->submitted_at)->not->toBeNull()
        ->and($payment->status)->toBe(PaymentVerificationStatus::Pending);

    Storage::disk('local')->assertExists($payment->proof_path);
    Storage::disk('public')->assertMissing($payment->proof_path);

    // 6. Advance past 15-minute expiry and run scheduler: waiting_verification MUST NOT expire
    $this->travel(20)->minutes();

    $this->artisan('bookings:expire-pending')
        ->expectsOutput('Expired 1 pending booking(s).')
        ->assertExitCode(0);

    expect($booking->fresh()?->status)->toBe(BookingStatus::WaitingVerification)
        ->and($staleBooking->fresh()?->status)->toBe(BookingStatus::Expired);

    $waitingSeats = BookingSeat::query()->where('booking_id', $booking->id)->get();
    expect($waitingSeats->every(fn (BookingSeat $seat): bool => $seat->lock_status === SeatLockStatus::Reserved && $seat->is_active === 1))->toBeTrue();

    $expiredSeat = BookingSeat::query()->where('booking_id', $staleBooking->id)->firstOrFail();
    expect($expiredSeat->lock_status)->toBe(SeatLockStatus::Released)
        ->and($expiredSeat->is_active)->toBeNull();

    // 7. Admin verifies FIFO queue, previews proof, and approves -> confirmed, BUYOUT, eticket_code issued
    $this->actingAs($fixture['admin'])
        ->get(route('admin.verifications.index'))
        ->assertOk()
        ->assertInertia(fn (Assert $page): Assert => $page
            ->component('admin/verifications/Index')
            ->has('bookings.data', 1)
            ->where('bookings.data.0.booking_code', $booking->booking_code)
        );

    $this->actingAs($fixture['admin'])
        ->get(route('bookings.payment-proof.file', $booking))
        ->assertOk()
        ->assertHeader('X-Content-Type-Options', 'nosniff');

    $this->actingAs($fixture['admin'])
        ->post(route('admin.verifications.approve', $booking))
        ->assertRedirect(route('admin.verifications.show', $booking));

    $booking->refresh();
    expect($booking->status)->toBe(BookingStatus::Confirmed)
        ->and($booking->eticket_code)->toMatch('/^ETK-\d{8}-[A-Z0-9]{4}$/')
        ->and($booking->verified_by)->toBe($fixture['admin']->id);

    $confirmedSeats = BookingSeat::query()->where('booking_id', $booking->id)->orderBy('seat_code')->get();
    expect($confirmedSeats->every(fn (BookingSeat $seat): bool => $seat->lock_status === SeatLockStatus::Buyout && $seat->is_active === 1))->toBeTrue();

    // 8. Customer views E-Ticket in /tickets and /tickets/{booking}, and BookingHome reflects BUYOUT seats
    $this->actingAs($customer)
        ->get(route('tickets.index'))
        ->assertOk()
        ->assertInertia(fn (Assert $page): Assert => $page
            ->component('customer/Tickets')
            ->where('counts.active', 1)
            ->where('activeTickets.0.booking_code', $booking->booking_code)
            ->where('activeTickets.0.eticket_code', $booking->eticket_code)
        );

    $this->actingAs($customer)
        ->get(route('tickets.show', $booking))
        ->assertOk()
        ->assertInertia(fn (Assert $page): Assert => $page
            ->component('customer/TicketShow')
            ->where('eTicket.eticket_code', $booking->eticket_code)
            ->where('eTicket.movie_title', 'Ford v Ferrari')
            ->where('eTicket.seats', ['R4-S6', 'R8-S5'])
        );

    $this->actingAs($customer)
        ->get(route('home', ['showtime' => $fixture['showtime']->id]))
        ->assertOk()
        ->assertInertia(fn (Assert $page): Assert => $page
            ->where('seatMap.3.left.5.state', 'buyout')
            ->where('seatMap.7.right.0.state', 'buyout')
        );

    Http::assertNothingSent();
});

it('requires rejection reason on admin reject, releases seats with is_active null, and allows another buyer to rebook', function (): void {
    Storage::fake('local');
    $this->travelTo(Carbon::create(2026, 12, 7, 10, 0, 0, 'Asia/Jakarta')->utc());

    $fixture = createE2eCinemaFixture();
    $firstBuyer = User::factory()->customer()->create(['name' => 'Pembeli Pertama']);
    $secondBuyer = User::factory()->customer()->create(['name' => 'Pembeli Kedua']);

    $this->actingAs($firstBuyer)->post(route('bookings.store'), [
        'showtime_id' => $fixture['showtime']->id,
        'seat_ids' => [$fixture['regularSeat']->id],
    ])->assertRedirect();

    $booking = Booking::query()->where('user_id', $firstBuyer->id)->firstOrFail();

    $this->actingAs($firstBuyer)->post(route('bookings.payment-proof.store', $booking), [
        'payment_method_id' => $fixture['activeBank']->id,
        'proof' => UploadedFile::fake()->image('proof.png', 400, 400),
    ])->assertRedirect();

    // Missing or too-short reason must be rejected
    $this->actingAs($fixture['admin'])
        ->post(route('admin.verifications.reject', $booking), [
            'rejection_reason' => '',
        ])
        ->assertSessionHasErrors('rejection_reason');

    $this->actingAs($fixture['admin'])
        ->post(route('admin.verifications.reject', $booking), [
            'rejection_reason' => 'abc',
        ])
        ->assertSessionHasErrors('rejection_reason');

    $reason = 'Nominal bukti transfer kurang dari total tagihan.';

    $this->actingAs($fixture['admin'])
        ->post(route('admin.verifications.reject', $booking), [
            'rejection_reason' => $reason,
        ])
        ->assertRedirect(route('admin.verifications.show', $booking));

    $booking->refresh();
    $releasedSeat = BookingSeat::query()->where('booking_id', $booking->id)->firstOrFail();

    expect($booking->status)->toBe(BookingStatus::Rejected)
        ->and($booking->rejection_reason)->toBe($reason)
        ->and($booking->eticket_code)->toBeNull()
        ->and($releasedSeat->lock_status)->toBe(SeatLockStatus::Released)
        ->and($releasedSeat->is_active)->toBeNull();

    // First buyer sees rejection reason on /tickets and /tickets/{booking}
    $this->actingAs($firstBuyer)
        ->get(route('tickets.show', $booking))
        ->assertOk()
        ->assertInertia(fn (Assert $page): Assert => $page
            ->component('customer/TicketShow')
            ->where('booking.status', 'rejected')
            ->where('booking.rejection_reason', $reason)
            ->where('eTicket', null)
        );

    // Second buyer sees seat available again and can rebook the exact same seat
    $this->actingAs($secondBuyer)
        ->get(route('home', ['showtime' => $fixture['showtime']->id]))
        ->assertOk()
        ->assertInertia(fn (Assert $page): Assert => $page
            ->where('seatMap.3.left.5.id', 'R4-S6')
            ->where('seatMap.3.left.5.state', 'available')
        );

    $this->actingAs($secondBuyer)
        ->post(route('bookings.store'), [
            'showtime_id' => $fixture['showtime']->id,
            'seat_ids' => [$fixture['regularSeat']->id],
        ])
        ->assertRedirect();

    $rebooked = Booking::query()->where('user_id', $secondBuyer->id)->firstOrFail();
    $rebookedSeat = BookingSeat::query()->where('booking_id', $rebooked->id)->firstOrFail();

    expect($rebooked->status)->toBe(BookingStatus::PendingPayment)
        ->and($rebookedSeat->lock_status)->toBe(SeatLockStatus::Reserved)
        ->and($rebookedSeat->is_active)->toBe(1)
        ->and(BookingSeat::query()
            ->where('showtime_id', $fixture['showtime']->id)
            ->where('seat_id', $fixture['regularSeat']->id)
            ->count())->toBe(2);
});

it('handles KinoCheck HTTP 200 error JSON fallback to manual input and renders customer pages 100% locally', function (): void {
    Http::preventStrayRequests();
    Cache::flush();
    Storage::fake('public');

    $admin = User::factory()->admin()->create();
    $cinema = Cinema::factory()->create(['is_active' => true]);
    $studio = Studio::factory()->create(['cinema_id' => $cinema->id, 'is_active' => true]);
    app(GenerateStudioSeatsAction::class)->handle($studio);

    Http::fake([
        'https://api.kinocheck.com/movies*' => Http::response([
            'error' => 'Error',
            'message' => 'movie not found',
            'path' => '/movies?id=missing404',
        ], 200),
    ]);

    // KinoCheck HTTP 200 error payload triggers graceful 404 + manual fallback signal
    $this->actingAs($admin)
        ->getJson(route('admin.kinocheck.lookup', ['query' => 'missing404']))
        ->assertNotFound()
        ->assertJsonPath('fallback_manual', true)
        ->assertJsonPath('not_found', true);

    expect(Cache::has('kinocheck:v2:movie:id:missing404:en'))->toBeFalse();

    // Admin falls back to manual movie entry + active showtime
    $this->actingAs($admin)
        ->post(route('admin.movies.store'), [
            'source' => MovieSource::Manual->value,
            'title' => 'Layar Nusantara',
            'release_year' => 2026,
            'duration_minutes' => 115,
            'synopsis' => 'Film manual setelah fallback KinoCheck.',
            'genres' => ['Drama'],
            'poster' => UploadedFile::fake()->image('poster.jpg', 400, 600),
            'status' => MovieStatus::NowPlaying->value,
        ])
        ->assertRedirect(route('admin.movies.index'));

    $manualMovie = Movie::query()->where('title', 'Layar Nusantara')->firstOrFail();

    $tomorrowDate = Carbon::now($cinema->timezone)->addDay()->toDateString();
    $this->actingAs($admin)
        ->post(route('admin.showtimes.store'), [
            'movie_id' => $manualMovie->id,
            'studio_id' => $studio->id,
            'show_date' => $tomorrowDate,
            'start_time' => '19:30',
            'regular_price' => 50000,
            'vip_price' => 80000,
            'status' => ShowtimeStatus::Active->value,
        ])
        ->assertSessionHasNoErrors();

    // Customer pages must never make any outbound HTTP call even when KinoCheck is completely offline
    Http::swap(Http::getFacadeRoot());
    Http::preventStrayRequests();
    Http::fake(static fn () => throw new RuntimeException('KinoCheck API must never be called on customer pages.'));

    $this->get(route('home'))
        ->assertOk()
        ->assertInertia(fn (Assert $page): Assert => $page
            ->where('activeMovie.title', 'Layar Nusantara')
        );

    $this->get(route('movies.index'))
        ->assertOk()
        ->assertInertia(fn (Assert $page): Assert => $page
            ->loadDeferredProps(fn (Assert $reload): Assert => $reload
                ->where('movies.0.title', 'Layar Nusantara')
            )
        );

    $this->get(route('movies.search', ['q' => 'Nusantara']))
        ->assertOk()
        ->assertInertia(fn (Assert $page): Assert => $page
            ->where('movies.0.title', 'Layar Nusantara')
        );

    $this->get(route('locations.index'))->assertOk();

    Http::assertNothingSent();
});

it('rejects customer (403) and redirects guests across every registered /admin/* route and protects private proof files against IDOR', function (): void {
    Storage::fake('local');

    $fixture = createE2eCinemaFixture();
    $owner = User::factory()->customer()->create();
    $intruder = User::factory()->customer()->create();

    $booking = Booking::factory()->waitingVerification()->create([
        'user_id' => $owner->id,
        'showtime_id' => $fixture['showtime']->id,
    ]);

    $proofPath = Storage::disk('local')->putFileAs(
        'payment-proofs/2026-12',
        UploadedFile::fake()->image('proof.png', 300, 300),
        'audit-idor-check.png',
    );

    Payment::factory()->create([
        'booking_id' => $booking->id,
        'payment_method_id' => $fixture['activeBank']->id,
        'proof_path' => $proofPath,
        'proof_mime' => 'image/png',
        'proof_size' => 1024,
    ]);

    // 1. Audit EVERY registered /admin/* route
    $adminRoutes = collect(Route::getRoutes()->getRoutes())
        ->filter(fn (RoutingRoute $route): bool => str_starts_with($route->uri(), 'admin'))
        ->values();

    expect($adminRoutes)->not->toBeEmpty();

    $routeParameters = [
        'movie' => $fixture['movie']->id,
        'cinema' => $fixture['cinema']->id,
        'studio' => $fixture['studio']->id,
        'showtime' => $fixture['showtime']->id,
        'payment_method' => $fixture['activeBank']->id,
        'paymentMethod' => $fixture['activeBank']->id,
        'booking' => $booking->id,
    ];

    $adminRequests = $adminRoutes->map(function (RoutingRoute $route) use ($routeParameters): array {
        $uri = $route->uri();
        $middleware = $route->gatherMiddleware();

        expect($middleware)->toContain('auth')
            ->and($middleware)->toContain('admin');

        $url = '/'.preg_replace_callback('/\{([^}]+)\}/', static function (array $matches) use ($routeParameters): string {
            $key = $matches[1];

            return (string) ($routeParameters[$key] ?? 1);
        }, $uri);

        $method = collect($route->methods())
            ->first(fn (string $verb): bool => $verb !== 'HEAD') ?? 'GET';

        return ['method' => $method, 'url' => $url];
    });

    // Guest must be redirected to login across every /admin/* route and private proof file
    foreach ($adminRequests as $request) {
        $this->call($request['method'], $request['url'])->assertRedirect(route('login'));
    }
    $this->get(route('bookings.payment-proof.file', $booking))->assertRedirect(route('login'));

    // Customer must be denied with 403 Forbidden across every /admin/* route
    foreach ($adminRequests as $request) {
        $this->actingAs($owner)->call($request['method'], $request['url'])->assertForbidden();
    }

    // 2. Verify private disk isolation (storage/app/private is NOT linked under public/storage)
    expect(config('filesystems.disks.local.root'))->toBe(storage_path('app/private'))
        ->and(config('filesystems.links'))->toBe([
            public_path('storage') => storage_path('app/public'),
        ]);

    // 3. Anti-IDOR on private payment proof & customer booking/ticket routes
    $this->actingAs($intruder)->get(route('bookings.show', $booking))->assertForbidden();
    $this->actingAs($intruder)->get(route('bookings.payment-proof.file', $booking))->assertForbidden();
    $this->actingAs($intruder)->post(route('bookings.cancel', $booking))->assertForbidden();
    $this->actingAs($intruder)->get(route('tickets.show', $booking))->assertForbidden();

    foreach ([$owner, $fixture['admin']] as $authorized) {
        $response = $this->actingAs($authorized)
            ->get(route('bookings.payment-proof.file', $booking));

        $response->assertOk()
            ->assertHeader('X-Content-Type-Options', 'nosniff');

        $cacheControl = (string) $response->headers->get('Cache-Control');
        expect($cacheControl)->toContain('private')
            ->and($cacheControl)->toContain('no-store');
    }
});

it('complies with DESIGN.md v2 dark-default/light tokens, anti-FOUC, typography, and SeatMap accessibility requirements', function (): void {
    $appBladeSource = file_get_contents(resource_path('views/app.blade.php'));
    $seatMapSource = file_get_contents(resource_path('js/components/cinema/SeatMap.tsx'));
    $appCssSource = file_get_contents(resource_path('css/app.css'));
    $themeSource = file_get_contents(resource_path('js/lib/theme.tsx'));
    $sidebarLibSource = file_get_contents(resource_path('js/lib/sidebar.ts'));
    $clientSidebarSource = file_get_contents(resource_path('js/components/cinema/Sidebar.tsx'));
    $adminShellSource = file_get_contents(resource_path('js/components/admin/AdminShell.tsx'));

    expect($appBladeSource)->toBeString()
        ->and($appBladeSource)->toContain('data-theme="dark"')
        ->and($appBladeSource)->toContain("'cinema-ticket:theme'")
        ->and($appBladeSource)->toContain('localStorage.getItem(key)')
        ->and($appBladeSource)->toContain('#0B0E14')
        ->and($appBladeSource)->toContain('#ECEFF5');

    expect($seatMapSource)->toBeString()
        ->and($seatMapSource)->toContain('aria-label={ariaLabel}')
        ->and($seatMapSource)->toContain('aria-pressed={selected}')
        ->and($seatMapSource)->toContain("state === 'reserved'")
        ->and($seatMapSource)->toContain("state === 'buyout'")
        ->and($seatMapSource)->toContain("state === 'selected'")
        ->and($seatMapSource)->toContain('M2.5 2.5 7.5 7.5M7.5 2.5 2.5 7.5')
        ->and($seatMapSource)->toContain('M2.1 5.2 4.1 7.2 7.9 2.9')
        ->and($seatMapSource)->toContain('var(--seat-available-fill)')
        ->and($seatMapSource)->toContain('var(--seat-reserved-fill)')
        ->and($seatMapSource)->toContain('var(--seat-buyout-fill)')
        ->and($seatMapSource)->toContain('var(--seat-selected-fill)');

    expect($appCssSource)->toBeString()
        ->and($appCssSource)->toContain("[data-theme='dark']")
        ->and($appCssSource)->toContain("[data-theme='light']")
        ->and($appCssSource)->toContain("'Plus Jakarta Sans', 'Inter'")
        ->and($appCssSource)->toContain("'JetBrains Mono'")
        ->and(strtolower($appCssSource))->toContain('#d43227')
        ->and(strtolower($appCssSource))->toContain('#0275b2')
        ->and($appCssSource)->toContain('@media (prefers-reduced-motion: reduce)');

    expect($themeSource)->toBeString()
        ->and($themeSource)->toContain("THEME_STORAGE_KEY = 'cinema-ticket:theme'")
        ->and($themeSource)->toContain("DEFAULT_THEME: ThemeMode = 'dark'");

    expect($sidebarLibSource)->toBeString()
        ->and($sidebarLibSource)->toContain("CLIENT_SIDEBAR_STORAGE_KEY = 'cinema-ticket:sidebar:client'")
        ->and($sidebarLibSource)->toContain("ADMIN_SIDEBAR_STORAGE_KEY = 'cinema-ticket:sidebar:admin'");

    expect($clientSidebarSource)->toBeString()
        ->and($clientSidebarSource)->toContain('CLIENT_SIDEBAR_STORAGE_KEY')
        ->and($clientSidebarSource)->toContain("from '@/routes'")
        ->and($clientSidebarSource)->not->toContain('axios');

    expect($adminShellSource)->toBeString()
        ->and($adminShellSource)->toContain('ADMIN_SIDEBAR_STORAGE_KEY')
        ->and($adminShellSource)->toContain("from '@/routes'")
        ->and($adminShellSource)->not->toContain('axios');
});
