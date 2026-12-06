<?php

use App\Enums\MovieStatus;
use App\Enums\ShowtimeStatus;
use App\Models\Cinema;
use App\Models\Movie;
use App\Models\MovieCast;
use App\Models\Showtime;
use App\Models\Studio;
use App\Models\User;
use Illuminate\Support\Facades\Http;
use Inertia\Testing\AssertableInertia as Assert;

it('renders local movies catalog with deferred prop and never calls KinoCheck API', function (): void {
    $this->withoutVite();

    Http::preventStrayRequests();
    Http::fake(static fn () => throw new RuntimeException('KinoCheck API must not be called from customer pages.'));

    $nowPlayingMovie = Movie::factory()->nowPlaying()->create([
        'title' => 'Ford v Ferrari',
        'duration_minutes' => 122,
        'genres' => ['Action', 'Drama'],
        'trailer_youtube_id' => 'zyYgDtY2AMY',
    ]);

    $comingSoonMovie = Movie::factory()->comingSoon()->create([
        'title' => 'The Wild Robot',
        'duration_minutes' => 102,
        'genres' => ['Animation', 'Family'],
        'trailer_youtube_id' => '67vbA5ZJdKQ',
    ]);

    Movie::factory()->draft()->create([
        'title' => 'Hidden Draft Film',
    ]);

    Movie::factory()->create([
        'title' => 'Old Archived Film',
        'status' => MovieStatus::Archived,
    ]);

    MovieCast::factory()->create([
        'movie_id' => $nowPlayingMovie->id,
        'actor_name' => 'Christian Bale',
        'role_name' => 'Ken Miles',
    ]);

    $this->get(route('movies.index'))
        ->assertOk()
        ->assertInertia(fn (Assert $page): Assert => $page
            ->component('customer/Movies')
            ->where('stats.total', 2)
            ->where('stats.now_playing', 1)
            ->where('stats.coming_soon', 1)
            ->missing('movies')
            ->loadDeferredProps(fn (Assert $reload): Assert => $reload
                ->has('movies', 2)
                ->where('movies.0.id', $nowPlayingMovie->id)
                ->where('movies.0.title', 'Ford v Ferrari')
                ->where('movies.0.duration_minutes', 122)
                ->where('movies.0.trailer_youtube_id', 'zyYgDtY2AMY')
                ->where('movies.0.casts.0.actor_name', 'Christian Bale')
                ->where('movies.1.id', $comingSoonMovie->id)
                ->where('movies.1.status', 'coming_soon')
            )
        );

    $this->get(route('movies.index', ['status' => 'coming_soon']))
        ->assertOk()
        ->assertInertia(fn (Assert $page): Assert => $page
            ->component('customer/Movies')
            ->loadDeferredProps(fn (Assert $reload): Assert => $reload
                ->has('movies', 1)
                ->where('movies.0.id', $comingSoonMovie->id)
            )
        );

    // Passing draft status must never expose draft or archived movies
    $this->get(route('movies.index', ['status' => 'draft']))
        ->assertOk()
        ->assertInertia(fn (Assert $page): Assert => $page
            ->component('customer/Movies')
            ->where('filters.status', '')
            ->loadDeferredProps(fn (Assert $reload): Assert => $reload
                ->has('movies', 2)
            )
        );

    Http::assertNothingSent();
});

it('searches local movies by title, genre, cast actor name, and active cinema location without KinoCheck', function (): void {
    $this->withoutVite();

    Http::preventStrayRequests();
    Http::fake(static fn () => throw new RuntimeException('KinoCheck API must not be called from customer search.'));

    $prospectMall = Cinema::factory()->create([
        'name' => 'Prospect Mall',
        'city' => 'Jakarta Selatan',
        'is_active' => true,
    ]);

    $grandIndonesia = Cinema::factory()->create([
        'name' => 'Grand Indonesia',
        'city' => 'Jakarta Pusat',
        'is_active' => true,
    ]);

    $inactiveCinema = Cinema::factory()->inactive()->create([
        'name' => 'Closed Cinema',
        'city' => 'Bekasi',
    ]);

    $prospectStudio = Studio::factory()->create(['cinema_id' => $prospectMall->id, 'is_active' => true]);
    $grandStudio = Studio::factory()->create(['cinema_id' => $grandIndonesia->id, 'is_active' => true]);
    $inactiveStudio = Studio::factory()->create(['cinema_id' => $inactiveCinema->id, 'is_active' => true]);

    $fordMovie = Movie::factory()->nowPlaying()->create([
        'title' => 'Ford v Ferrari',
        'genres' => ['Action', 'Drama', 'Biography'],
    ]);
    MovieCast::factory()->create([
        'movie_id' => $fordMovie->id,
        'actor_name' => 'Christian Bale',
        'role_name' => 'Ken Miles',
    ]);

    $duneMovie = Movie::factory()->nowPlaying()->create([
        'title' => 'Dune: Part Two',
        'genres' => ['Sci-Fi', 'Adventure'],
    ]);
    MovieCast::factory()->create([
        'movie_id' => $duneMovie->id,
        'actor_name' => 'Timothee Chalamet',
        'role_name' => 'Paul Atreides',
    ]);

    $draftMovie = Movie::factory()->draft()->create([
        'title' => 'Ford Secret Draft',
        'genres' => ['Action'],
    ]);
    MovieCast::factory()->create([
        'movie_id' => $draftMovie->id,
        'actor_name' => 'Christian Bale',
    ]);

    Showtime::factory()->create([
        'movie_id' => $fordMovie->id,
        'studio_id' => $prospectStudio->id,
        'status' => ShowtimeStatus::Active,
    ]);

    Showtime::factory()->create([
        'movie_id' => $duneMovie->id,
        'studio_id' => $grandStudio->id,
        'status' => ShowtimeStatus::Active,
    ]);

    // Cancelled showtime & inactive cinema should not match location search
    Showtime::factory()->create([
        'movie_id' => $fordMovie->id,
        'studio_id' => $inactiveStudio->id,
        'status' => ShowtimeStatus::Active,
    ]);
    Showtime::factory()->cancelled()->create([
        'movie_id' => $fordMovie->id,
        'studio_id' => $grandStudio->id,
    ]);

    // Search by title (excludes draft)
    $this->get(route('movies.search', ['q' => 'Ford']))
        ->assertOk()
        ->assertInertia(fn (Assert $page): Assert => $page
            ->component('customer/Search')
            ->has('movies', 1)
            ->where('movies.0.id', $fordMovie->id)
        );

    // Search by cast actor name
    $this->get(route('movies.search', ['q' => 'Timothee']))
        ->assertOk()
        ->assertInertia(fn (Assert $page): Assert => $page
            ->component('customer/Search')
            ->has('movies', 1)
            ->where('movies.0.id', $duneMovie->id)
        );

    // Search by genre chip filter (case-insensitive normalization)
    $this->get(route('movies.search', ['genre' => 'sci-fi']))
        ->assertOk()
        ->assertInertia(fn (Assert $page): Assert => $page
            ->component('customer/Search')
            ->has('movies', 1)
            ->where('movies.0.id', $duneMovie->id)
        );

    // Search by active cinema name in query
    $this->get(route('movies.search', ['q' => 'Grand Indonesia']))
        ->assertOk()
        ->assertInertia(fn (Assert $page): Assert => $page
            ->component('customer/Search')
            ->has('movies', 1)
            ->where('movies.0.id', $duneMovie->id)
        );

    // Inactive cinema must not match
    $this->get(route('movies.search', ['q' => 'Closed Cinema']))
        ->assertOk()
        ->assertInertia(fn (Assert $page): Assert => $page
            ->component('customer/Search')
            ->has('movies', 0)
        );

    // Filter by explicit cinema selector
    $this->get(route('movies.search', ['cinema' => $prospectMall->id]))
        ->assertOk()
        ->assertInertia(fn (Assert $page): Assert => $page
            ->component('customer/Search')
            ->has('movies', 1)
            ->where('movies.0.id', $fordMovie->id)
        );

    Http::assertNothingSent();
});

it('lists only active cinemas and stores selected active cinema in session', function (): void {
    $this->withoutVite();

    Http::preventStrayRequests();
    Http::fake(static fn () => throw new RuntimeException('KinoCheck API must not be called from customer locations.'));

    $prospectMall = Cinema::factory()->create([
        'name' => 'Prospect Mall',
        'city' => 'Jakarta Selatan',
        'is_active' => true,
    ]);

    $grandIndonesia = Cinema::factory()->create([
        'name' => 'Grand Indonesia',
        'city' => 'Jakarta Pusat',
        'is_active' => true,
    ]);

    $inactiveCinema = Cinema::factory()->inactive()->create([
        'name' => 'Inactive Mall',
        'city' => 'Bandung',
    ]);

    Studio::factory()->create(['cinema_id' => $prospectMall->id, 'is_active' => true]);
    $grandStudio = Studio::factory()->create(['cinema_id' => $grandIndonesia->id, 'is_active' => true]);

    $movie = Movie::factory()->nowPlaying()->create();
    Showtime::factory()->create([
        'movie_id' => $movie->id,
        'studio_id' => $grandStudio->id,
        'status' => ShowtimeStatus::Active,
    ]);

    $this->get(route('locations.index'))
        ->assertOk()
        ->assertInertia(fn (Assert $page): Assert => $page
            ->component('customer/Locations')
            ->has('cinemas', 2)
            ->where('cinemas.0.name', 'Grand Indonesia')
            ->where('cinemas.0.active_movies_count', 1)
            ->where('cinemas.1.name', 'Prospect Mall')
        );

    $customer = User::factory()->customer()->create([
        'default_cinema_id' => $prospectMall->id,
    ]);

    $this->actingAs($customer)
        ->post(route('locations.select'), [
            'cinema_id' => $grandIndonesia->id,
        ])
        ->assertRedirect(route('home'))
        ->assertSessionHas('active_cinema_id', $grandIndonesia->id);

    // Subsequent customer page request resolves Grand Indonesia from session
    $this->actingAs($customer)
        ->get(route('locations.index'))
        ->assertOk()
        ->assertInertia(fn (Assert $page): Assert => $page
            ->where('activeCinema.id', $grandIndonesia->id)
            ->where('activeCinema.name', 'Grand Indonesia')
        );

    // Rejects inactive cinema without mutating session
    $this->actingAs($customer)
        ->from(route('locations.index'))
        ->post(route('locations.select'), [
            'cinema_id' => $inactiveCinema->id,
        ])
        ->assertRedirect(route('locations.index'))
        ->assertSessionHasErrors('cinema_id')
        ->assertSessionHas('active_cinema_id', $grandIndonesia->id);

    Http::assertNothingSent();
});
