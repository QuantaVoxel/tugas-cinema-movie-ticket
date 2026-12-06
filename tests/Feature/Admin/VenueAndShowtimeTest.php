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
