<?php

use App\Actions\Admin\GenerateStudioSeatsAction;
use App\Enums\BookingStatus;
use App\Enums\MovieStatus;
use App\Enums\SeatLockStatus;
use App\Enums\ShowtimeStatus;
use App\Models\Booking;
use App\Models\BookingSeat;
use App\Models\Cinema;
use App\Models\Movie;
use App\Models\Seat;
use App\Models\Showtime;
use App\Models\Studio;
use App\Models\User;
use Illuminate\Support\Carbon;
use Illuminate\Support\Facades\Route;
use Inertia\Testing\AssertableInertia as Assert;

function createSchedulableMovie(array $overrides = []): Movie
{
    return Movie::factory()->nowPlaying()->create([
        'duration_minutes' => 120,
        'synopsis' => 'Film aksi berdurasi penuh dengan cerita mendalam.',
        'poster_path' => 'movies/posters/sample-poster.jpg',
        ...$overrides,
    ]);
}

it('forbids guests and customer users from accessing admin venue and showtime endpoints', function (): void {
    if (! Route::has('login')) {
        Route::get('/login', fn () => response('login'))->name('login');
        Route::getRoutes()->refreshNameLookups();
    }

    $customer = User::factory()->customer()->create();
    $cinema = Cinema::factory()->create();

    $this->get(route('admin.venues.index'))->assertRedirect(route('login'));
    $this->get(route('admin.showtimes.index'))->assertRedirect(route('login'));
    $this->post(route('admin.cinemas.store'), [])->assertRedirect(route('login'));

    $this->actingAs($customer)->get(route('admin.venues.index'))->assertForbidden();
    $this->actingAs($customer)->get(route('admin.showtimes.index'))->assertForbidden();
    $this->actingAs($customer)->post(route('admin.cinemas.store'), [
        'name' => 'Test Mall',
        'city' => 'Jakarta',
        'timezone' => 'Asia/Jakarta',
    ])->assertForbidden();
    $this->actingAs($customer)->post(route('admin.studios.store'), [
        'cinema_id' => $cinema->id,
        'name' => 'Studio 1',
        'r1_seats_per_side' => 8,
    ])->assertForbidden();
});

it('allows admin to CRUD cinemas and protects cinemas with active studio showtimes from deletion', function (): void {
    $this->withoutVite();
    $admin = User::factory()->admin()->create();

    $this->actingAs($admin)
        ->post(route('admin.cinemas.store'), [
            'name' => 'Prospect Mall',
            'city' => 'Jakarta Selatan',
            'address' => 'Jl. Pondok Indah',
            'timezone' => 'Asia/Jakarta',
            'is_active' => true,
        ])
        ->assertRedirect();

    $cinema = Cinema::query()->where('name', 'Prospect Mall')->firstOrFail();
    expect($cinema->slug)->toBe('prospect-mall')
        ->and($cinema->timezone)->toBe('Asia/Jakarta')
        ->and($cinema->is_active)->toBeTrue();

    // Duplicate name gets unique slug
    $this->actingAs($admin)
        ->post(route('admin.cinemas.store'), [
            'name' => 'Prospect Mall',
            'city' => 'Bandung',
            'timezone' => 'Asia/Jakarta',
        ])
        ->assertRedirect();

    $secondCinema = Cinema::query()->where('city', 'Bandung')->firstOrFail();
    expect($secondCinema->slug)->toBe('prospect-mall-2');

    // Update cinema
    $this->actingAs($admin)
        ->put(route('admin.cinemas.update', $secondCinema), [
            'name' => 'Prospect Mall Bandung',
            'city' => 'Bandung',
            'address' => 'Jl. Dago No. 10',
            'timezone' => 'Asia/Makassar',
            'is_active' => false,
        ])
        ->assertRedirect();

    expect($secondCinema->fresh()?->name)->toBe('Prospect Mall Bandung')
        ->and($secondCinema->fresh()?->timezone)->toBe('Asia/Makassar')
        ->and($secondCinema->fresh()?->is_active)->toBeFalse();

    // Render venues Inertia page
    $this->actingAs($admin)
        ->get(route('admin.venues.index'))
        ->assertOk()
        ->assertInertia(fn (Assert $page) => $page
            ->component('admin/venues/Index')
            ->has('cinemas', 2)
        );

    // Cinema without showtimes can be deleted
    $this->actingAs($admin)
        ->delete(route('admin.cinemas.destroy', $secondCinema))
        ->assertRedirect();

    $this->assertModelMissing($secondCinema);

    // Cinema with showtimes cannot be deleted
    $studio = Studio::factory()->create(['cinema_id' => $cinema->id]);
    Showtime::factory()->create(['studio_id' => $studio->id]);

    $this->actingAs($admin)
        ->delete(route('admin.cinemas.destroy', $cinema))
        ->assertRedirect()
        ->assertSessionHasErrors('cinema');

    $this->assertModelExists($cinema);
});

it('generates 132 or 134 seats on studio creation and prevents seat layout change after showtimes exist', function (): void {
    $admin = User::factory()->admin()->create();
    $cinema = Cinema::factory()->create();
    $otherCinema = Cinema::factory()->create();

    // Create 132-seat studio (R1 8+8 inset)
    $this->actingAs($admin)
        ->post(route('admin.studios.store'), [
            'cinema_id' => $cinema->id,
            'name' => 'Studio 1',
            'r1_seats_per_side' => 8,
            'is_active' => true,
        ])
        ->assertRedirect();

    $studio1 = Studio::query()->where('cinema_id', $cinema->id)->where('name', 'Studio 1')->firstOrFail();
    expect($studio1->total_seats)->toBe(132)
        ->and($studio1->seats()->count())->toBe(132)
        ->and($studio1->seats()->where('row_code', 'R1')->count())->toBe(16)
        ->and($studio1->seats()->where('row_code', 'R1')->where('is_inset', true)->count())->toBe(16)
        ->and($studio1->seats()->where('row_label', 'VIP')->count())->toBe(8);

    // Create 134-seat studio (R1 9+9)
    $this->actingAs($admin)
        ->post(route('admin.studios.store'), [
            'cinema_id' => $cinema->id,
            'name' => 'Studio 2',
            'r1_seats_per_side' => 9,
            'is_active' => true,
        ])
        ->assertRedirect();

    $studio2 = Studio::query()->where('cinema_id', $cinema->id)->where('name', 'Studio 2')->firstOrFail();
    expect($studio2->total_seats)->toBe(134)
        ->and($studio2->seats()->count())->toBe(134)
        ->and($studio2->seats()->where('row_code', 'R1')->count())->toBe(18)
        ->and($studio2->seats()->where('row_code', 'R1')->where('is_inset', false)->count())->toBe(18);

    // Duplicate studio name in same cinema is rejected
    $this->actingAs($admin)
        ->post(route('admin.studios.store'), [
            'cinema_id' => $cinema->id,
            'name' => 'Studio 1',
            'r1_seats_per_side' => 8,
        ])
        ->assertSessionHasErrors('name');

    // Same studio name in different cinema is allowed
    $this->actingAs($admin)
        ->post(route('admin.studios.store'), [
            'cinema_id' => $otherCinema->id,
            'name' => 'Studio 1',
            'r1_seats_per_side' => 8,
        ])
        ->assertSessionHasNoErrors();

    // Update studio layout before showtimes exist (8 -> 9 regenerates 134 seats)
    $this->actingAs($admin)
        ->put(route('admin.studios.update', $studio1), [
            'cinema_id' => $cinema->id,
            'name' => 'Studio 1 Premier',
            'r1_seats_per_side' => 9,
            'is_active' => true,
        ])
        ->assertSessionHasNoErrors();

    expect($studio1->fresh()?->total_seats)->toBe(134)
        ->and($studio1->seats()->count())->toBe(134);

    // Attach a showtime, then modifying seat configuration must be rejected
    Showtime::factory()->create(['studio_id' => $studio1->id]);

    $this->actingAs($admin)
        ->put(route('admin.studios.update', $studio1), [
            'cinema_id' => $cinema->id,
            'name' => 'Studio 1 Premier',
            'r1_seats_per_side' => 8,
            'is_active' => true,
        ])
        ->assertSessionHasErrors('r1_seats_per_side');

    expect($studio1->fresh()?->r1_seats_per_side)->toBe(9);
});

it('rejects non-now-playing or incomplete movies when scheduling an active showtime', function (): void {
    $admin = User::factory()->admin()->create();
    $studio = Studio::factory()->create();

    $draftMovie = createSchedulableMovie(['status' => MovieStatus::Draft]);
    $comingSoonMovie = createSchedulableMovie(['status' => MovieStatus::ComingSoon]);
    $noPosterMovie = createSchedulableMovie(['poster_path' => null]);
    $noSynopsisMovie = createSchedulableMovie(['synopsis' => '']);

    foreach ([$draftMovie, $comingSoonMovie, $noPosterMovie, $noSynopsisMovie] as $invalidMovie) {
        $this->actingAs($admin)
            ->post(route('admin.showtimes.store'), [
                'movie_id' => $invalidMovie->id,
                'studio_id' => $studio->id,
                'show_date' => '2026-12-15',
                'start_time' => '19:45',
                'regular_price' => 50000,
                'vip_price' => 85000,
                'status' => ShowtimeStatus::Active->value,
            ])
            ->assertSessionHasErrors('movie_id');
    }

    expect(Showtime::query()->count())->toBe(0);

    // Movie with trailer_thumbnail_url (from KinoCheck) and no poster_path is schedulable
    $apiThumbnailMovie = createSchedulableMovie([
        'poster_path' => null,
        'trailer_thumbnail_url' => 'https://i.ytimg.com/vi/zyYgDtY2AMY/maxresdefault.jpg',
    ]);

    $this->actingAs($admin)
        ->post(route('admin.showtimes.store'), [
            'movie_id' => $apiThumbnailMovie->id,
            'studio_id' => $studio->id,
            'show_date' => '2026-12-15',
            'start_time' => '19:45',
            'regular_price' => 50000,
            'vip_price' => 85000,
            'status' => ShowtimeStatus::Active->value,
        ])
        ->assertRedirect();

    expect(Showtime::query()->where('movie_id', $apiThumbnailMovie->id)->count())->toBe(1);
});

it('calculates timezone-aware UTC timestamps and enforces anti-overlap on the same studio', function (): void {
    $this->withoutVite();
    config()->set('cinema.cleaning_buffer_minutes', 15);

    $admin = User::factory()->admin()->create();
    $cinema = Cinema::factory()->create(['timezone' => 'Asia/Makassar']); // UTC+8
    $studio1 = Studio::factory()->create(['cinema_id' => $cinema->id, 'name' => 'Studio 1']);
    $studio2 = Studio::factory()->create(['cinema_id' => $cinema->id, 'name' => 'Studio 2']);
    $movie = createSchedulableMovie(['duration_minutes' => 120]);

    // 19:00 Asia/Makassar (UTC+8) = 11:00 UTC; ends_at = 11:00 + 120m + 15m = 13:15 UTC (21:15 WITA)
    $this->actingAs($admin)
        ->post(route('admin.showtimes.store'), [
            'movie_id' => $movie->id,
            'studio_id' => $studio1->id,
            'show_date' => '2026-12-20',
            'start_time' => '19:00',
            'regular_price' => 55000,
            'vip_price' => 90000,
            'status' => ShowtimeStatus::Active->value,
        ])
        ->assertSessionHasNoErrors();

    $firstShowtime = Showtime::query()->firstOrFail();

    expect($firstShowtime->show_date->toDateString())->toBe('2026-12-20')
        ->and($firstShowtime->starts_at->copy()->utc()->format('Y-m-d H:i:s'))->toBe('2026-12-20 11:00:00')
        ->and($firstShowtime->ends_at->copy()->utc()->format('Y-m-d H:i:s'))->toBe('2026-12-20 13:15:00')
        ->and($firstShowtime->regular_price)->toBe(55000)
        ->and($firstShowtime->vip_price)->toBe(90000);

    // Overlapping inside duration or cleaning buffer (21:14 WITA) on same studio -> rejected
    $this->actingAs($admin)
        ->post(route('admin.showtimes.store'), [
            'movie_id' => $movie->id,
            'studio_id' => $studio1->id,
            'show_date' => '2026-12-20',
            'start_time' => '21:14',
            'regular_price' => 55000,
            'vip_price' => 90000,
        ])
        ->assertSessionHasErrors('start_time');

    // Overlapping earlier showtime (17:00 -> ends 19:15 > 19:00) on same studio -> rejected
    $this->actingAs($admin)
        ->post(route('admin.showtimes.store'), [
            'movie_id' => $movie->id,
            'studio_id' => $studio1->id,
            'show_date' => '2026-12-20',
            'start_time' => '17:00',
            'regular_price' => 55000,
            'vip_price' => 90000,
        ])
        ->assertSessionHasErrors('start_time');

    // Exact boundary (21:15 WITA) on same studio -> allowed
    $this->actingAs($admin)
        ->post(route('admin.showtimes.store'), [
            'movie_id' => $movie->id,
            'studio_id' => $studio1->id,
            'show_date' => '2026-12-20',
            'start_time' => '21:15',
            'regular_price' => 60000,
            'vip_price' => 95000,
        ])
        ->assertSessionHasNoErrors();

    // Same 19:00 slot on a different studio -> allowed
    $this->actingAs($admin)
        ->post(route('admin.showtimes.store'), [
            'movie_id' => $movie->id,
            'studio_id' => $studio2->id,
            'show_date' => '2026-12-20',
            'start_time' => '19:00',
            'regular_price' => 55000,
            'vip_price' => 90000,
        ])
        ->assertSessionHasNoErrors();

    expect(Showtime::query()->count())->toBe(3);

    // Updating second showtime on studio 1 to overlap first showtime -> rejected; keeping non-overlapping -> allowed
    $secondShowtime = Showtime::query()
        ->where('studio_id', $studio1->id)
        ->whereKeyNot($firstShowtime->id)
        ->firstOrFail();

    $this->actingAs($admin)
        ->put(route('admin.showtimes.update', $secondShowtime), [
            'movie_id' => $movie->id,
            'studio_id' => $studio1->id,
            'show_date' => '2026-12-20',
            'start_time' => '20:30',
            'regular_price' => 60000,
            'vip_price' => 95000,
            'status' => ShowtimeStatus::Active->value,
        ])
        ->assertSessionHasErrors('start_time');

    $this->actingAs($admin)
        ->put(route('admin.showtimes.update', $secondShowtime), [
            'movie_id' => $movie->id,
            'studio_id' => $studio1->id,
            'show_date' => '2026-12-20',
            'start_time' => '21:30',
            'regular_price' => 65000,
            'vip_price' => 100000,
            'status' => ShowtimeStatus::Active->value,
        ])
        ->assertSessionHasNoErrors();

    expect($secondShowtime->fresh()?->regular_price)->toBe(65000);

    // Showtimes index renders properly
    $this->actingAs($admin)
        ->get(route('admin.showtimes.index'))
        ->assertOk()
        ->assertInertia(fn (Assert $page) => $page
            ->component('admin/showtimes/Index')
            ->has('showtimes.data', 3)
        );
});

it('prevents permanent deletion of showtimes with active reserved or buyout seats and allows deleting unlocked showtimes', function (): void {
    $admin = User::factory()->admin()->create();
    $studio = Studio::factory()->create();
    app(GenerateStudioSeatsAction::class)->handle($studio);
    $seat = Seat::query()->where('studio_id', $studio->id)->firstOrFail();
    $movie = createSchedulableMovie();

    $reservedShowtime = Showtime::factory()->create([
        'movie_id' => $movie->id,
        'studio_id' => $studio->id,
        'starts_at' => Carbon::parse('2026-12-21 10:00:00', 'UTC'),
        'ends_at' => Carbon::parse('2026-12-21 12:15:00', 'UTC'),
    ]);

    $reservedBooking = Booking::factory()->create([
        'showtime_id' => $reservedShowtime->id,
        'status' => BookingStatus::PendingPayment,
    ]);

    BookingSeat::factory()->create([
        'booking_id' => $reservedBooking->id,
        'showtime_id' => $reservedShowtime->id,
        'seat_id' => $seat->id,
        'seat_code' => $seat->seat_code,
        'lock_status' => SeatLockStatus::Reserved,
        'is_active' => 1,
    ]);

    $this->actingAs($admin)
        ->delete(route('admin.showtimes.destroy', $reservedShowtime))
        ->assertRedirect()
        ->assertSessionHasErrors('showtime');

    $this->assertModelExists($reservedShowtime);

    $buyoutShowtime = Showtime::factory()->create([
        'movie_id' => $movie->id,
        'studio_id' => $studio->id,
        'starts_at' => Carbon::parse('2026-12-21 13:00:00', 'UTC'),
        'ends_at' => Carbon::parse('2026-12-21 15:15:00', 'UTC'),
    ]);

    $confirmedBooking = Booking::factory()->confirmed()->create([
        'showtime_id' => $buyoutShowtime->id,
    ]);

    BookingSeat::factory()->buyout()->create([
        'booking_id' => $confirmedBooking->id,
        'showtime_id' => $buyoutShowtime->id,
        'seat_id' => $seat->id,
        'seat_code' => $seat->seat_code,
        'is_active' => 1,
    ]);

    $this->actingAs($admin)
        ->delete(route('admin.showtimes.destroy', $buyoutShowtime))
        ->assertRedirect()
        ->assertSessionHasErrors('showtime');

    $this->assertModelExists($buyoutShowtime);

    $freeShowtime = Showtime::factory()->create([
        'movie_id' => $movie->id,
        'studio_id' => $studio->id,
        'starts_at' => Carbon::parse('2026-12-21 16:00:00', 'UTC'),
        'ends_at' => Carbon::parse('2026-12-21 18:15:00', 'UTC'),
    ]);

    $this->actingAs($admin)
        ->delete(route('admin.showtimes.destroy', $freeShowtime))
        ->assertRedirect()
        ->assertSessionHasNoErrors();

    $this->assertModelMissing($freeShowtime);
});

it('provides unpaginated calendarShowtimes synced with filters without breaking table pagination', function (): void {
    $this->withoutVite();

    $admin = User::factory()->admin()->create();
    $cinemaA = Cinema::factory()->create(['name' => 'Cinema A', 'timezone' => 'Asia/Jakarta']);
    $cinemaB = Cinema::factory()->create(['name' => 'Cinema B', 'timezone' => 'Asia/Jakarta']);
    $studioA = Studio::factory()->create(['cinema_id' => $cinemaA->id]);
    $studioB = Studio::factory()->create(['cinema_id' => $cinemaB->id]);
    $movieA = createSchedulableMovie(['title' => 'Film A']);
    $movieB = createSchedulableMovie(['title' => 'Film B']);

    // Create 17 showtimes in Dec 2026 at Cinema A (exceeds table pagination of 15)
    for ($day = 10; $day <= 26; $day++) {
        $startUtc = Carbon::parse(sprintf('2026-12-%02d 05:00:00', $day), 'UTC');
        Showtime::factory()->create([
            'movie_id' => $movieA->id,
            'studio_id' => $studioA->id,
            'show_date' => sprintf('2026-12-%02d', $day),
            'starts_at' => $startUtc,
            'ends_at' => $startUtc->copy()->addMinutes(135),
            'status' => ShowtimeStatus::Active,
        ]);
    }

    // Plus 1 showtime at Cinema B with Movie B on 2026-12-15
    $cinemaBStart = Carbon::parse('2026-12-15 08:00:00', 'UTC');
    Showtime::factory()->create([
        'movie_id' => $movieB->id,
        'studio_id' => $studioB->id,
        'show_date' => '2026-12-15',
        'starts_at' => $cinemaBStart,
        'ends_at' => $cinemaBStart->copy()->addMinutes(135),
        'status' => ShowtimeStatus::Cancelled,
    ]);

    // Unfiltered index for 2026-12: table paginated at 15, calendarShowtimes holds all 18
    $this->actingAs($admin)
        ->get(route('admin.showtimes.index', ['calendar_month' => '2026-12']))
        ->assertOk()
        ->assertInertia(fn (Assert $page) => $page
            ->component('admin/showtimes/Index')
            ->where('calendarMonth', '2026-12')
            ->has('showtimes.data', 15)
            ->has('calendarShowtimes', 18)
        );

    // Filtering by cinema_id + show_date filters table to 1 row on that date, while calendarShowtimes keeps all 17 for Cinema A in Dec 2026
    $this->actingAs($admin)
        ->get(route('admin.showtimes.index', [
            'cinema_id' => $cinemaA->id,
            'show_date' => '2026-12-15',
            'calendar_month' => '2026-12',
        ]))
        ->assertOk()
        ->assertInertia(fn (Assert $page) => $page
            ->component('admin/showtimes/Index')
            ->has('showtimes.data', 1)
            ->has('calendarShowtimes', 17)
        );

    // Filtering by movie_id + status filters both table and calendarShowtimes
    $this->actingAs($admin)
        ->get(route('admin.showtimes.index', [
            'movie_id' => $movieB->id,
            'status' => ShowtimeStatus::Cancelled->value,
            'calendar_month' => '2026-12',
        ]))
        ->assertOk()
        ->assertInertia(fn (Assert $page) => $page
            ->component('admin/showtimes/Index')
            ->has('showtimes.data', 1)
            ->has('calendarShowtimes', 1)
        );
});

it('previews auto_range and manual_times batch slots with cleaning buffer, timezone, and past detection', function (): void {
    config()->set('cinema.cleaning_buffer_minutes', 15);
    Carbon::setTestNow(Carbon::parse('2026-12-19 10:00:00', 'Asia/Makassar'));

    try {
        $admin = User::factory()->admin()->create();
        $customer = User::factory()->customer()->create();
        $cinema = Cinema::factory()->create(['timezone' => 'Asia/Makassar']); // UTC+8
        $studio = Studio::factory()->create(['cinema_id' => $cinema->id]);
        $movie = createSchedulableMovie(['duration_minutes' => 120]);
        $existingMovie = createSchedulableMovie(['title' => 'Film Eksisting', 'duration_minutes' => 120]);

        // Existing showtime on 2026-12-20 12:00 WITA (04:00 UTC) -> ends 14:15 WITA (06:15 UTC)
        Showtime::factory()->create([
            'movie_id' => $existingMovie->id,
            'studio_id' => $studio->id,
            'show_date' => '2026-12-20',
            'starts_at' => Carbon::parse('2026-12-20 12:00:00', 'Asia/Makassar')->utc(),
            'ends_at' => Carbon::parse('2026-12-20 14:15:00', 'Asia/Makassar')->utc(),
            'status' => ShowtimeStatus::Active,
        ]);

        // Customer is forbidden
        $this->actingAs($customer)
            ->postJson(route('admin.showtimes.preview-batch'), [])
            ->assertForbidden();

        // Auto range on 2026-12-20 (Sunday, dayOfWeek = 0) from 10:00 to 16:00 (step = 135m -> 10:00, 12:15, 14:30)
        // 10:00-12:15 conflicts with 12:00-14:15 (since 12:00 < 12:15)
        // 12:15-14:30 conflicts with 12:00-14:15
        // 14:30-16:45 is valid
        $response = $this->actingAs($admin)
            ->postJson(route('admin.showtimes.preview-batch'), [
                'movie_id' => $movie->id,
                'studio_id' => $studio->id,
                'start_date' => '2026-12-19',
                'end_date' => '2026-12-21',
                'days_of_week' => [0], // Sunday only = 2026-12-20
                'time_mode' => 'auto_range',
                'range_start_time' => '10:00',
                'range_end_time' => '16:00',
                'extra_gap_minutes' => 0,
                'regular_price' => 50000,
                'vip_price' => 85000,
                'status' => ShowtimeStatus::Active->value,
            ]);

        $response->assertOk()
            ->assertJsonPath('cinema_timezone', 'Asia/Makassar')
            ->assertJsonPath('cleaning_buffer_minutes', 15)
            ->assertJsonPath('summary.total', 3)
            ->assertJsonPath('summary.valid_count', 1)
            ->assertJsonPath('summary.conflict_count', 2)
            ->assertJsonPath('summary.past_count', 0)
            ->assertJsonPath('slots.0.start_time', '10:00')
            ->assertJsonPath('slots.0.status_check', 'conflict')
            ->assertJsonPath('slots.0.conflicting_movie_title', 'Film Eksisting')
            ->assertJsonPath('slots.1.start_time', '12:15')
            ->assertJsonPath('slots.1.status_check', 'conflict')
            ->assertJsonPath('slots.2.start_time', '14:30')
            ->assertJsonPath('slots.2.status_check', 'valid');

        // Manual times with a past slot (2026-12-19 09:00 < 10:00) and intra-batch overlap on 2026-12-21 (15:00 & 16:00)
        $manualResponse = $this->actingAs($admin)
            ->postJson(route('admin.showtimes.preview-batch'), [
                'movie_id' => $movie->id,
                'studio_id' => $studio->id,
                'start_date' => '2026-12-19',
                'end_date' => '2026-12-21',
                'days_of_week' => [6, 1], // Sat Dec 19 & Mon Dec 21
                'time_mode' => 'manual_times',
                'start_times' => ['09:00', '15:00', '16:00'],
                'regular_price' => 50000,
                'vip_price' => 85000,
                'status' => ShowtimeStatus::Active->value,
            ]);

        $manualResponse->assertOk()
            ->assertJsonPath('summary.total', 6)
            ->assertJsonPath('summary.past_count', 1) // 2026-12-19 09:00
            ->assertJsonPath('summary.conflict_count', 2) // 16:00 conflicts with 15:00 on both days
            ->assertJsonPath('summary.valid_count', 3); // 19th 15:00, 21st 15:00, and... wait: 19th 15:00 valid, 19th 16:00 conflict, 21st 15:00 valid, 21st 16:00 conflict -> actually 2 valid + 2 conflict + 1 past? Wait: 19th has 09:00 (past), 15:00 (valid), 16:00 (conflict). 21st has 09:00 (valid), 15:00 (valid), 16:00 (conflict). Total valid = 3!
    } finally {
        Carbon::setTestNow();
    }
});

it('stores batch showtimes atomically with skip_conflicts modes and rejects invalid movies', function (): void {
    config()->set('cinema.cleaning_buffer_minutes', 15);
    Carbon::setTestNow(Carbon::parse('2026-12-18 08:00:00', 'Asia/Jakarta'));

    try {
        $admin = User::factory()->admin()->create();
        $cinema = Cinema::factory()->create(['timezone' => 'Asia/Makassar']); // UTC+8
        $studio = Studio::factory()->create(['cinema_id' => $cinema->id]);
        $movie = createSchedulableMovie(['duration_minutes' => 120]);
        $draftMovie = createSchedulableMovie(['status' => MovieStatus::Draft]);

        // Reject incomplete / non-now-playing movie
        $this->actingAs($admin)
            ->post(route('admin.showtimes.store-batch'), [
                'movie_id' => $draftMovie->id,
                'studio_id' => $studio->id,
                'start_date' => '2026-12-20',
                'end_date' => '2026-12-21',
                'time_mode' => 'manual_times',
                'start_times' => ['14:00'],
                'regular_price' => 50000,
                'vip_price' => 85000,
            ])
            ->assertSessionHasErrors('movie_id');

        // Existing showtime on 2026-12-20 14:00–16:15 WITA
        Showtime::factory()->create([
            'movie_id' => $movie->id,
            'studio_id' => $studio->id,
            'show_date' => '2026-12-20',
            'starts_at' => Carbon::parse('2026-12-20 14:00:00', 'Asia/Makassar')->utc(),
            'ends_at' => Carbon::parse('2026-12-20 16:15:00', 'Asia/Makassar')->utc(),
            'status' => ShowtimeStatus::Active,
        ]);

        // Strict mode (skip_conflicts = false) rejects whole batch when any slot conflicts
        $this->actingAs($admin)
            ->post(route('admin.showtimes.store-batch'), [
                'movie_id' => $movie->id,
                'studio_id' => $studio->id,
                'start_date' => '2026-12-20',
                'end_date' => '2026-12-21',
                'time_mode' => 'manual_times',
                'start_times' => ['14:00', '19:00'],
                'regular_price' => 55000,
                'vip_price' => 90000,
                'skip_conflicts' => false,
            ])
            ->assertSessionHasErrors('batch');

        expect(Showtime::query()->count())->toBe(1);

        // Skip conflicts mode (skip_conflicts = true) creates the 3 valid slots (Dec 20 19:00, Dec 21 14:00, Dec 21 19:00)
        $this->actingAs($admin)
            ->post(route('admin.showtimes.store-batch'), [
                'movie_id' => $movie->id,
                'studio_id' => $studio->id,
                'start_date' => '2026-12-20',
                'end_date' => '2026-12-21',
                'time_mode' => 'manual_times',
                'start_times' => ['14:00', '19:00'],
                'regular_price' => 55000,
                'vip_price' => 90000,
                'skip_conflicts' => true,
            ])
            ->assertRedirect()
            ->assertSessionHasNoErrors()
            ->assertSessionHas('success');

        expect(Showtime::query()->count())->toBe(4);

        // Verify UTC conversion on Dec 21 19:00 WITA (= 11:00 UTC, ends 13:15 UTC)
        $dec21Evening = Showtime::query()
            ->whereDate('show_date', '2026-12-21')
            ->where('starts_at', Carbon::parse('2026-12-21 11:00:00', 'UTC'))
            ->firstOrFail();

        expect($dec21Evening->ends_at->copy()->utc()->format('Y-m-d H:i:s'))->toBe('2026-12-21 13:15:00')
            ->and($dec21Evening->regular_price)->toBe(55000)
            ->and($dec21Evening->vip_price)->toBe(90000);
    } finally {
        Carbon::setTestNow();
    }
});
