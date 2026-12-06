<?php

use App\Actions\Admin\GenerateStudioSeatsAction;
use App\Enums\BookingStatus;
use App\Enums\SeatLockStatus;
use App\Enums\ShowtimeStatus;
use App\Models\Booking;
use App\Models\BookingSeat;
use App\Models\Cinema;
use App\Models\Movie;
use App\Models\MovieCast;
use App\Models\Seat;
use App\Models\Showtime;
use App\Models\Studio;
use App\Models\User;
use App\Services\SeatMapBuilder;
use Illuminate\Support\Carbon;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Http;
use Inertia\Testing\AssertableInertia as Assert;

/**
 * @return array{cinema: Cinema, studio: Studio, movie: Movie, showtime: Showtime}
 */
function createHomeShowtimeFixture(array $cinemaOverrides = [], array $studioOverrides = [], array $movieOverrides = [], array $showtimeOverrides = []): array
{
    $cinema = Cinema::factory()->create([
        'name' => 'Prospect Mall',
        'city' => 'Jakarta Selatan',
        'timezone' => 'Asia/Jakarta',
        'is_active' => true,
        ...$cinemaOverrides,
    ]);

    $studio = Studio::factory()->create([
        'cinema_id' => $cinema->id,
        'name' => 'Studio 1',
        'r1_seats_per_side' => 8,
        'is_active' => true,
        ...$studioOverrides,
    ]);
    app(GenerateStudioSeatsAction::class)->handle($studio);

    $movie = Movie::factory()->nowPlaying()->create([
        'title' => 'Ford v Ferrari',
        'duration_minutes' => 122,
        'genres' => ['Action', 'Drama', 'Biography'],
        'synopsis' => 'American car designer Carroll Shelby and driver Ken Miles battle corporate interference.',
        'trailer_youtube_id' => 'zyYgDtY2AMY',
        ...$movieOverrides,
    ]);

    $localTomorrow = Carbon::now($cinema->timezone)->startOfDay()->addDay()->setTime(19, 45);
    $startsAtUtc = $localTomorrow->copy()->utc();

    $showtime = Showtime::factory()->create([
        'movie_id' => $movie->id,
        'studio_id' => $studio->id,
        'show_date' => $localTomorrow->toDateString(),
        'starts_at' => $startsAtUtc,
        'ends_at' => $startsAtUtc->copy()->addMinutes(137),
        'regular_price' => 50000,
        'vip_price' => 85000,
        'status' => ShowtimeStatus::Active,
        ...$showtimeOverrides,
    ]);

    return compact('cinema', 'studio', 'movie', 'showtime');
}

it('renders BookingHome props matching ARCHITECTURE §8.2 without calling KinoCheck API', function (): void {
    $this->withoutVite();
    $this->travelTo(Carbon::create(2026, 12, 7, 10, 0, 0, 'Asia/Jakarta')->utc());

    Http::preventStrayRequests();
    Http::fake(static fn () => throw new RuntimeException('KinoCheck API must never be called on BookingHome.'));

    $fixture = createHomeShowtimeFixture();

    MovieCast::factory()->create([
        'movie_id' => $fixture['movie']->id,
        'actor_name' => 'Christian Bale',
        'role_name' => 'Ken Miles',
        'sort_order' => 0,
    ]);
    MovieCast::factory()->create([
        'movie_id' => $fixture['movie']->id,
        'actor_name' => 'Matt Damon',
        'role_name' => 'Carroll Shelby',
        'sort_order' => 1,
    ]);

    // Draft / coming soon movies must never appear in BookingHome movie list
    Movie::factory()->comingSoon()->create(['title' => 'Coming Soon Film']);
    Movie::factory()->draft()->create(['title' => 'Draft Film']);

    $expectedDate = $fixture['showtime']->show_date->toDateString();
    $expectedShortDate = $fixture['showtime']->starts_at->copy()->setTimezone('Asia/Jakarta')->format('d.m.y');

    $this->get(route('home'))
        ->assertOk()
        ->assertInertia(fn (Assert $page): Assert => $page
            ->component('customer/BookingHome')
            ->has('cinemas', 1)
            ->where('activeCinema.id', $fixture['cinema']->id)
            ->where('activeCinema.name', 'Prospect Mall')
            ->has('movies', 1)
            ->where('activeMovie.id', $fixture['movie']->id)
            ->where('activeMovie.title', 'Ford v Ferrari')
            ->where('activeMovie.duration_minutes', 122)
            ->where('activeMovie.genres', ['Action', 'Drama', 'Biography'])
            ->where('activeMovie.trailer_youtube_id', 'zyYgDtY2AMY')
            ->has('activeMovie.casts', 2)
            ->where('activeMovie.casts.0.actor_name', 'Christian Bale')
            ->has('dateChips', 9)
            ->where('dateChips.1.date', $expectedDate)
            ->where('dateChips.1.has_showtimes', true)
            ->where('dateChips.1.is_active', true)
            ->where('todayLabel', 'Monday, December, 7')
            ->has('showtimesForDate', 1)
            ->where('showtimesForDate.0.id', $fixture['showtime']->id)
            ->where('showtimesForDate.0.starts_at_time', '19:45')
            ->where('showtimesForDate.0.is_active', true)
            ->where('activeShowtime.id', $fixture['showtime']->id)
            ->where('activeShowtime.starts_at_time', '19:45')
            ->where('activeShowtime.short_date', $expectedShortDate)
            ->where('activeShowtime.cinema_name', 'Prospect Mall')
            ->where('activeShowtime.studio_name', 'Studio 1')
            ->where('activeShowtime.max_seats_per_booking', 6)
            ->has('seatMap', 8)
            ->where('seatMap.0.label', 'R1')
            ->where('seatMap.0.is_inset', true)
            ->where('seatMap.0.has_walkway_after', false)
            ->has('seatMap.0.left', 8)
            ->has('seatMap.0.right', 8)
            ->where('seatMap.1.label', 'R2')
            ->where('seatMap.1.has_walkway_after', true)
            ->has('seatMap.1.left', 9)
            ->has('seatMap.1.right', 9)
            ->where('seatMap.7.label', 'VIP')
            ->where('seatMap.7.row_code', 'R8')
            ->where('seatMap.7.is_vip', true)
            ->has('seatMap.7.left', 4)
            ->has('seatMap.7.right', 4)
            ->where('seatMap.7.right.0.id', 'R8-S5')
            ->where('seatMap.7.right.0.vip', true)
            ->where('seatMap.7.right.0.price', 85000)
            ->where('seatMap.7.right.0.state', 'available')
        );

    Http::assertNothingSent();
});

it('accurately maps available, reserved, buyout, and released seat states in 2 constant queries without N+1', function (): void {
    $this->withoutVite();
    $this->travelTo(Carbon::create(2026, 12, 7, 10, 0, 0, 'Asia/Jakarta')->utc());

    $fixture = createHomeShowtimeFixture();
    $showtime = $fixture['showtime'];
    $studio = $fixture['studio'];

    $reservedSeat = Seat::query()->where('studio_id', $studio->id)->where('seat_code', 'R4-S6')->firstOrFail();
    $buyoutSeat = Seat::query()->where('studio_id', $studio->id)->where('seat_code', 'R8-S5')->firstOrFail();
    $releasedSeat = Seat::query()->where('studio_id', $studio->id)->where('seat_code', 'R2-S3')->firstOrFail();

    $pendingBooking = Booking::factory()->create([
        'showtime_id' => $showtime->id,
        'status' => BookingStatus::PendingPayment,
    ]);
    BookingSeat::factory()->create([
        'booking_id' => $pendingBooking->id,
        'showtime_id' => $showtime->id,
        'seat_id' => $reservedSeat->id,
        'seat_code' => $reservedSeat->seat_code,
        'lock_status' => SeatLockStatus::Reserved,
        'is_active' => 1,
    ]);

    $confirmedBooking = Booking::factory()->confirmed()->create([
        'showtime_id' => $showtime->id,
    ]);
    BookingSeat::factory()->buyout()->create([
        'booking_id' => $confirmedBooking->id,
        'showtime_id' => $showtime->id,
        'seat_id' => $buyoutSeat->id,
        'seat_code' => $buyoutSeat->seat_code,
        'seat_type' => $buyoutSeat->seat_type,
        'unit_price' => $showtime->vip_price,
    ]);

    // Historical released bookings (e.g. expired/rejected) must not block availability
    foreach ([BookingStatus::Expired, BookingStatus::Rejected, BookingStatus::Cancelled] as $terminalStatus) {
        $historicalBooking = Booking::factory()->create([
            'showtime_id' => $showtime->id,
            'status' => $terminalStatus,
        ]);
        BookingSeat::factory()->released()->create([
            'booking_id' => $historicalBooking->id,
            'showtime_id' => $showtime->id,
            'seat_id' => $releasedSeat->id,
            'seat_code' => $releasedSeat->seat_code,
        ]);
    }

    // Verify SeatMapBuilder uses at most 2 constant queries regardless of 132 seats and multiple bookings
    DB::flushQueryLog();
    DB::enableQueryLog();

    $builtRows = app(SeatMapBuilder::class)->build($showtime);

    $queries = DB::getQueryLog();
    DB::disableQueryLog();

    expect($queries)->toHaveCount(2)
        ->and($builtRows)->toHaveCount(8);

    $flatSeats = collect($builtRows)
        ->flatMap(static fn (array $row): array => [...$row['left'], ...$row['right']])
        ->keyBy('id');

    expect($flatSeats->get('R4-S6')['state'])->toBe('reserved')
        ->and($flatSeats->get('R8-S5')['state'])->toBe('buyout')
        ->and($flatSeats->get('R2-S3')['state'])->toBe('available')
        ->and($flatSeats->get('R1-S1')['state'])->toBe('available')
        ->and($flatSeats->get('R1-S1')['price'])->toBe(50000)
        ->and($flatSeats->get('R8-S5')['price'])->toBe(85000);

    $this->get(route('home', ['showtime' => $showtime->id]))
        ->assertOk()
        ->assertInertia(fn (Assert $page): Assert => $page
            ->where('seatMap.3.left.5.id', 'R4-S6')
            ->where('seatMap.3.left.5.state', 'reserved')
            ->where('seatMap.7.right.0.id', 'R8-S5')
            ->where('seatMap.7.right.0.state', 'buyout')
            ->where('seatMap.1.left.2.id', 'R2-S3')
            ->where('seatMap.1.left.2.state', 'available')
        );
});

it('filters cinema, movie, date, and showtime via query parameters cleanly', function (): void {
    $this->withoutVite();
    $this->travelTo(Carbon::create(2026, 12, 7, 10, 0, 0, 'Asia/Jakarta')->utc());

    $first = createHomeShowtimeFixture(
        cinemaOverrides: ['name' => 'Prospect Mall'],
        movieOverrides: ['title' => 'Ford v Ferrari'],
    );

    $secondCinema = Cinema::factory()->create([
        'name' => 'Grand Indonesia',
        'city' => 'Jakarta Pusat',
        'timezone' => 'Asia/Jakarta',
        'is_active' => true,
    ]);
    $secondStudio = Studio::factory()->fullFirstRow()->create([
        'cinema_id' => $secondCinema->id,
        'name' => 'IMAX Hall',
        'is_active' => true,
    ]);
    app(GenerateStudioSeatsAction::class)->handle($secondStudio);

    $secondMovie = Movie::factory()->nowPlaying()->create([
        'title' => 'Dune: Part Two',
        'duration_minutes' => 166,
    ]);

    $dayTwoStart = Carbon::now('Asia/Jakarta')->startOfDay()->addDays(2)->setTime(14, 15)->utc();
    $dayTwoLateStart = Carbon::now('Asia/Jakarta')->startOfDay()->addDays(2)->setTime(20, 30)->utc();

    $earlyShowtime = Showtime::factory()->create([
        'movie_id' => $secondMovie->id,
        'studio_id' => $secondStudio->id,
        'show_date' => '2026-12-09',
        'starts_at' => $dayTwoStart,
        'ends_at' => $dayTwoStart->copy()->addMinutes(181),
        'status' => ShowtimeStatus::Active,
    ]);

    $lateShowtime = Showtime::factory()->create([
        'movie_id' => $secondMovie->id,
        'studio_id' => $secondStudio->id,
        'show_date' => '2026-12-09',
        'starts_at' => $dayTwoLateStart,
        'ends_at' => $dayTwoLateStart->copy()->addMinutes(181),
        'status' => ShowtimeStatus::Active,
    ]);

    $this->get(route('home', [
        'cinema' => $secondCinema->id,
        'movie' => $secondMovie->id,
        'date' => '2026-12-09',
        'showtime' => $lateShowtime->id,
    ]))
        ->assertOk()
        ->assertInertia(fn (Assert $page): Assert => $page
            ->component('customer/BookingHome')
            ->where('activeCinema.id', $secondCinema->id)
            ->where('activeCinema.name', 'Grand Indonesia')
            ->where('activeMovie.id', $secondMovie->id)
            ->where('activeMovie.title', 'Dune: Part Two')
            ->where('dateChips.2.date', '2026-12-09')
            ->where('dateChips.2.is_active', true)
            ->has('showtimesForDate', 2)
            ->where('showtimesForDate.0.id', $earlyShowtime->id)
            ->where('showtimesForDate.0.is_active', false)
            ->where('showtimesForDate.1.id', $lateShowtime->id)
            ->where('showtimesForDate.1.is_active', true)
            ->where('activeShowtime.id', $lateShowtime->id)
            ->where('activeShowtime.starts_at_time', '20:30')
            ->where('activeShowtime.studio_name', 'IMAX Hall')
            ->where('seatMap.0.is_inset', false)
            ->has('seatMap.0.left', 9)
        );

    // Passing only ?movie= pointing to another cinema automatically selects an available cinema
    $this->get(route('home', ['movie' => $secondMovie->id]))
        ->assertOk()
        ->assertInertia(fn (Assert $page): Assert => $page
            ->where('activeCinema.id', $secondCinema->id)
            ->where('activeMovie.id', $secondMovie->id)
            ->where('activeShowtime.id', $earlyShowtime->id)
        );

    // Invalid query parameters fall back cleanly without errors
    $this->get(route('home', [
        'cinema' => 999999,
        'movie' => 'invalid',
        'date' => 'not-a-date',
        'showtime' => 999999,
    ]))
        ->assertOk()
        ->assertInertia(fn (Assert $page): Assert => $page
            ->component('customer/BookingHome')
            ->where('activeCinema.id', $first['cinema']->id)
            ->where('activeMovie.id', $first['movie']->id)
        );
});

it('redirects guests to login on checkout POST and preserves intended schedule URL', function (): void {
    $this->withoutVite();
    $this->travelTo(Carbon::create(2026, 12, 7, 10, 0, 0, 'Asia/Jakarta')->utc());

    $fixture = createHomeShowtimeFixture();
    $seat = Seat::query()
        ->where('studio_id', $fixture['studio']->id)
        ->where('seat_code', 'R8-S5')
        ->firstOrFail();

    // Direct POST checkout as guest redirects to login
    $this->post(route('bookings.store'), [
        'showtime_id' => $fixture['showtime']->id,
        'seat_ids' => [$seat->id],
    ])->assertRedirect(route('login'));

    // Guest redirected to login with intended BookingHome filters returns to exact schedule after login
    $intendedHomeUrl = route('home', [
        'cinema' => $fixture['cinema']->id,
        'movie' => $fixture['movie']->id,
        'date' => $fixture['showtime']->show_date->toDateString(),
        'showtime' => $fixture['showtime']->id,
    ], absolute: false);

    $customer = User::factory()->customer()->create([
        'email' => 'customer-home@example.com',
        'password' => 'secret-pass-123',
    ]);

    $this->get(route('login', ['intended' => $intendedHomeUrl]))->assertOk();

    $this->post(route('login.store'), [
        'email' => 'customer-home@example.com',
        'password' => 'secret-pass-123',
    ])->assertRedirect($intendedHomeUrl);

    $this->assertAuthenticatedAs($customer);
});

it('renders BookingHome gracefully when no cinemas or showtimes exist', function (): void {
    $this->withoutVite();

    $this->get(route('home'))
        ->assertOk()
        ->assertInertia(fn (Assert $page): Assert => $page
            ->component('customer/BookingHome')
            ->where('cinemas', [])
            ->where('activeCinema', null)
            ->where('movies', [])
            ->where('activeMovie', null)
            ->has('dateChips', 9)
            ->where('showtimesForDate', [])
            ->where('activeShowtime', null)
            ->where('seatMap', [])
        );
});
