<?php

use App\Enums\MovieSource;
use App\Enums\MovieStatus;
use App\Models\Movie;
use App\Models\User;
use App\Services\KinoCheck\KinoCheckClient;
use App\Services\Omdb\OmdbClient;
use App\Services\Storage\MediaStorageService;
use Illuminate\Http\Client\Request;
use Illuminate\Http\UploadedFile;
use Illuminate\Support\Facades\Cache;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Http;
use Illuminate\Support\Facades\Log;
use Illuminate\Support\Facades\Storage;
use Inertia\Testing\AssertableInertia as Assert;

it('restricts admin omdb routes to admin users only', function (): void {
    $customer = User::factory()->customer()->create();

    $this->getJson(route('admin.omdb.search', ['query' => 'Avengers']))->assertUnauthorized();
    $this->getJson(route('admin.omdb.import', ['imdb_id' => 'tt4154796']))->assertUnauthorized();
    $this->postJson(route('admin.omdb.quick-import'), ['imdb_id' => 'tt4154796'])->assertUnauthorized();

    $this->get(route('admin.omdb.search', ['query' => 'Avengers']))->assertRedirect(route('login'));

    $this->actingAs($customer)->getJson(route('admin.omdb.search', ['query' => 'Avengers']))->assertForbidden();
    $this->actingAs($customer)->getJson(route('admin.omdb.import', ['imdb_id' => 'tt4154796']))->assertForbidden();
    $this->actingAs($customer)->postJson(route('admin.omdb.quick-import'), ['imdb_id' => 'tt4154796'])->assertForbidden();
});

it('validates search parameters and flags already imported movies in one query without exposing api key', function (): void {
    Http::preventStrayRequests();
    Cache::flush();
    config()->set('services.omdb.api_key', 'super-secret-omdb-key');

    $admin = User::factory()->admin()->create();

    $existingMovie = Movie::factory()->create([
        'source' => MovieSource::KinoCheck,
        'imdb_id' => 'tt4154796',
        'title' => 'Avengers: Endgame',
    ]);

    // Validation boundary checks
    $this->actingAs($admin)
        ->getJson(route('admin.omdb.search', ['query' => 'a']))
        ->assertUnprocessable()
        ->assertJsonValidationErrors(['query']);

    $this->actingAs($admin)
        ->getJson(route('admin.omdb.search', ['query' => '  a  ']))
        ->assertUnprocessable()
        ->assertJsonValidationErrors(['query']);

    $this->actingAs($admin)
        ->getJson(route('admin.omdb.search', ['query' => 'Avengers', 'year' => 1850, 'page' => 101]))
        ->assertUnprocessable()
        ->assertJsonValidationErrors(['year', 'page']);

    Http::fake([
        'https://www.omdbapi.com/*' => Http::response([
            'Search' => [
                [
                    'Title' => 'Avengers: Endgame',
                    'Year' => '2019',
                    'imdbID' => 'tt4154796',
                    'Type' => 'movie',
                    'Poster' => 'https://m.media-amazon.com/images/endgame.jpg',
                ],
                [
                    'Title' => 'Avengers: Infinity War',
                    'Year' => '2018–',
                    'imdbID' => 'tt4154756',
                    'Type' => 'movie',
                    'Poster' => 'N/A',
                ],
            ],
            'totalResults' => '2',
            'Response' => 'True',
        ]),
    ]);

    DB::enableQueryLog();
    DB::flushQueryLog();

    $response = $this->actingAs($admin)
        ->getJson(route('admin.omdb.search', [
            'query' => 'Avengers',
            'year' => 2019,
            'page' => 1,
        ]));

    $queries = DB::getQueryLog();
    DB::disableQueryLog();

    $movieSelectQueries = array_values(array_filter(
        $queries,
        static fn (array $entry): bool => str_contains(strtolower((string) ($entry['query'] ?? '')), 'from "movies"')
            || str_contains(strtolower((string) ($entry['query'] ?? '')), 'from `movies`'),
    ));

    expect($movieSelectQueries)->toHaveCount(1);

    $response->assertOk()
        ->assertJsonPath('total_results', 2)
        ->assertJsonPath('page', 1)
        ->assertJsonCount(2, 'items')
        ->assertJsonPath('items.0.imdb_id', 'tt4154796')
        ->assertJsonPath('items.0.year', 2019)
        ->assertJsonPath('items.0.poster_url', 'https://m.media-amazon.com/images/endgame.jpg')
        ->assertJsonPath('items.0.already_imported', true)
        ->assertJsonPath('items.0.existing_movie_id', $existingMovie->id)
        ->assertJsonPath('items.1.imdb_id', 'tt4154756')
        ->assertJsonPath('items.1.year', 2018)
        ->assertJsonPath('items.1.poster_url', null)
        ->assertJsonPath('items.1.already_imported', false)
        ->assertJsonPath('items.1.existing_movie_id', null);

    expect($response->getContent())->not->toContain('super-secret-omdb-key');

    Http::assertSent(fn (Request $request): bool => str_contains($request->url(), 'https://www.omdbapi.com/')
        && ($request->data()['apikey'] ?? null) === 'super-secret-omdb-key'
        && ($request->data()['s'] ?? null) === 'Avengers'
        && ($request->data()['type'] ?? null) === 'movie'
        && (string) ($request->data()['y'] ?? '') === '2019'
        && (string) ($request->data()['page'] ?? '') === '1');
});

it('handles omdb search not found cleanly and differentiates too many results, quota limit, invalid key, missing key, and timeout', function (): void {
    Http::preventStrayRequests();
    Cache::flush();

    $admin = User::factory()->admin()->create();

    // 1. Missing API key must fail without outbound HTTP calls
    config()->set('services.omdb.api_key', '');
    $this->actingAs($admin)
        ->getJson(route('admin.omdb.search', ['query' => 'Dune']))
        ->assertStatus(503)
        ->assertJsonPath('fallback_manual', true);
    Http::assertNothingSent();

    // 2. Movie not found on search -> empty list (200) and NOT cached
    config()->set('services.omdb.api_key', 'secret-omdb-key');
    Http::fake([
        'https://www.omdbapi.com/*s=UnknownFilm*' => Http::response([
            'Response' => 'False',
            'Error' => 'Movie not found!',
        ]),
        'https://www.omdbapi.com/*s=Th*' => Http::response([
            'Response' => 'False',
            'Error' => 'Too many results.',
        ]),
        'https://www.omdbapi.com/*s=InvalidKeyTest*' => Http::response([
            'Response' => 'False',
            'Error' => 'Invalid API key!',
        ], 401),
        'https://www.omdbapi.com/*s=TimeoutMovie*' => Http::failedConnection('cURL error 28: Connection timed out with https://www.omdbapi.com/?apikey=secret-omdb-key'),
        'https://www.omdbapi.com/*s=LimitMovie*' => Http::response([
            'Response' => 'False',
            'Error' => 'Request limit reached!',
        ]),
    ]);

    $this->actingAs($admin)
        ->getJson(route('admin.omdb.search', ['query' => 'UnknownFilm']))
        ->assertOk()
        ->assertJsonPath('items', [])
        ->assertJsonPath('total_results', 0);

    // 3. Too many results -> 422
    $this->actingAs($admin)
        ->getJson(route('admin.omdb.search', ['query' => 'Th']))
        ->assertStatus(422)
        ->assertJsonPath('fallback_manual', true);

    // 4. Invalid API key / 401 -> 502 without leaking secret
    $invalidKeyResp = $this->actingAs($admin)
        ->getJson(route('admin.omdb.search', ['query' => 'InvalidKeyTest']))
        ->assertStatus(502)
        ->assertJsonPath('fallback_manual', true);
    expect($invalidKeyResp->getContent())->not->toContain('secret-omdb-key');

    // 5. Connection timeout -> retries once (2 attempts) then 504 without leaking secret in logs
    Log::spy();
    $timeoutResp = $this->actingAs($admin)
        ->getJson(route('admin.omdb.search', ['query' => 'TimeoutMovie']))
        ->assertStatus(504)
        ->assertJsonPath('fallback_manual', true);
    expect($timeoutResp->getContent())->not->toContain('secret-omdb-key');

    Log::shouldHaveReceived('warning')->withArgs(function (string $message, array $context): bool {
        return str_contains($message, 'OMDb API connection failure')
            && ! str_contains((string) ($context['error'] ?? ''), 'secret-omdb-key');
    });

    // 6. Request limit reached! activates cooldown cache and blocks subsequent requests
    $this->actingAs($admin)
        ->getJson(route('admin.omdb.search', ['query' => 'LimitMovie']))
        ->assertStatus(429)
        ->assertJsonPath('rate_limited', true)
        ->assertJsonPath('fallback_manual', true);

    expect(Cache::get(OmdbClient::RATE_LIMIT_CACHE_KEY))->toBeTrue();

    // Next request skips outbound HTTP immediately because cooldown is active
    $sentCountBeforeCooldownHit = count(Http::recorded());
    $this->actingAs($admin)
        ->getJson(route('admin.omdb.import', ['imdb_id' => 'tt4154796']))
        ->assertStatus(429)
        ->assertJsonPath('rate_limited', true);

    expect(count(Http::recorded()))->toBe($sentCountBeforeCooldownHit);
});

it('fetches OMDb detail and KinoCheck in parallel, merges fields, handles KinoCheck fallback quirks, and caches plain arrays', function (): void {
    Http::preventStrayRequests();

    $previousStore = config('cache.default');
    config()->set('cache.default', 'database');
    Cache::forgetDriver('database');
    Cache::store('database')->flush();
    config()->set('services.omdb.api_key', 'omdb-parallel-key');
    config()->set('services.kinocheck.api_key', 'kc-parallel-key');

    try {
        $admin = User::factory()->admin()->create();

        Http::fake([
            'https://www.omdbapi.com/*i=tt4154796*' => Http::response([
                'Title' => 'Avengers: Endgame',
                'Year' => '2019',
                'Released' => '26 Apr 2019',
                'Runtime' => '181 min',
                'Genre' => 'Action, Adventure, Drama',
                'Actors' => 'Robert Downey Jr., Chris Evans, Mark Ruffalo',
                'Plot' => 'Adrift in space with no food or water, Tony Stark sends a message to Pepper Potts.',
                'Poster' => 'https://m.media-amazon.com/images/endgame-poster.jpg',
                'imdbID' => 'tt4154796',
                'Response' => 'True',
            ]),
            'https://api.kinocheck.com/movies*imdb_id=tt4154796*' => Http::response([
                'id' => 'ly4',
                'type' => 'movie',
                'tmdb_id' => 299534,
                'imdb_id' => 'tt4154796',
                'title' => 'Avengers: Endgame',
                'release_date' => '2019-04-24',
                'trailer' => [
                    'youtube_video_id' => 'QDd3GilVvAU',
                    'thumbnail' => 'https://cdn.kinocheck.com/i/6tsn74sz2l.jpg',
                    'url' => 'https://www.youtube.com/watch?v=QDd3GilVvAU',
                    'genres' => ['Action', 'Sci-Fi'],
                ],
            ]),
            // Case 2: KinoCheck returns HTTP 200 {"error": ...} and OMDb has N/A values
            'https://www.omdbapi.com/*i=tt9990001*' => Http::response([
                'Title' => 'Indie Festival Film',
                'Year' => '2025',
                'Released' => 'N/A',
                'Runtime' => 'N/A',
                'Genre' => 'Drama, N/A',
                'Actors' => 'N/A',
                'Plot' => 'N/A',
                'Poster' => 'N/A',
                'imdbID' => 'tt9990001',
                'Response' => 'True',
            ]),
            'https://api.kinocheck.com/movies*imdb_id=tt9990001*' => Http::response([
                'error' => 'Error',
                'message' => 'movie not found',
            ], 200),
            // Case 3: KinoCheck timeout/404 fallback
            'https://www.omdbapi.com/*i=tt9990002*' => Http::response([
                'Title' => 'Timeout Fallback Film',
                'Year' => '2024',
                'Released' => '15 Nov 2024',
                'Runtime' => '105 min',
                'Genre' => 'Thriller',
                'Actors' => 'Jane Doe, John Smith',
                'Plot' => 'A suspenseful story.',
                'Poster' => 'https://m.media-amazon.com/images/thriller.jpg',
                'imdbID' => 'tt9990002',
                'Response' => 'True',
            ]),
            'https://api.kinocheck.com/movies*imdb_id=tt9990002*' => Http::failedConnection('KinoCheck timeout'),
        ]);

        // Cold call -> executes parallel Http::pool for OMDb + KinoCheck
        $this->actingAs($admin)
            ->getJson(route('admin.omdb.import', ['imdb_id' => 'TT4154796']))
            ->assertOk()
            ->assertJsonPath('movie.source', MovieSource::KinoCheck->value)
            ->assertJsonPath('movie.imdb_id', 'tt4154796')
            ->assertJsonPath('movie.tmdb_id', 299534)
            ->assertJsonPath('movie.kinocheck_id', 'ly4')
            ->assertJsonPath('movie.title', 'Avengers: Endgame')
            ->assertJsonPath('movie.release_year', 2019)
            ->assertJsonPath('movie.release_date', '2019-04-26')
            ->assertJsonPath('movie.duration_minutes', 181)
            ->assertJsonPath('movie.synopsis', 'Adrift in space with no food or water, Tony Stark sends a message to Pepper Potts.')
            ->assertJsonPath('movie.genres', ['Action', 'Adventure', 'Drama', 'Sci-Fi'])
            ->assertJsonPath('movie.cast_names', ['Robert Downey Jr.', 'Chris Evans', 'Mark Ruffalo'])
            ->assertJsonPath('movie.omdb_poster_url', 'https://m.media-amazon.com/images/endgame-poster.jpg')
            ->assertJsonPath('movie.trailer_youtube_id', 'QDd3GilVvAU')
            ->assertJsonPath('movie.trailer_url', 'https://www.youtube.com/watch?v=QDd3GilVvAU')
            ->assertJsonPath('movie.trailer_thumbnail_url', 'https://cdn.kinocheck.com/i/6tsn74sz2l.jpg')
            ->assertJsonPath('movie.kinocheck_found', true)
            ->assertJsonPath('movie.kinocheck_notice', null)
            ->assertJsonPath('movie.already_imported', false)
            ->assertJsonPath('movie.existing_movie_id', null);

        expect(Cache::store('database')->get('omdb:v1:detail:tt4154796'))->toBeArray()
            ->and(Cache::store('database')->get('kinocheck:v2:movie:imdb_id:tt4154796:en'))->toBeArray();

        $recordedCountAfterFirstCall = count(Http::recorded());

        // Second call -> served purely from plain-array database cache (0 new HTTP requests)
        $this->actingAs($admin)
            ->getJson(route('admin.omdb.import', ['imdb_id' => 'tt4154796']))
            ->assertOk()
            ->assertJsonPath('movie.tmdb_id', 299534)
            ->assertJsonPath('movie.kinocheck_id', 'ly4')
            ->assertJsonPath('movie.duration_minutes', 181);

        expect(count(Http::recorded()))->toBe($recordedCountAfterFirstCall);

        // KinoCheck HTTP 200 error quirk + OMDb N/A values still succeed safely
        $this->actingAs($admin)
            ->getJson(route('admin.omdb.import', ['imdb_id' => 'tt9990001']))
            ->assertOk()
            ->assertJsonPath('movie.source', MovieSource::Manual->value)
            ->assertJsonPath('movie.kinocheck_found', false)
            ->assertJsonPath('movie.kinocheck_id', null)
            ->assertJsonPath('movie.tmdb_id', null)
            ->assertJsonPath('movie.release_date', null)
            ->assertJsonPath('movie.duration_minutes', null)
            ->assertJsonPath('movie.synopsis', null)
            ->assertJsonPath('movie.genres', ['Drama'])
            ->assertJsonPath('movie.cast_names', [])
            ->assertJsonPath('movie.omdb_poster_url', null);

        // KinoCheck timeout still succeeds with OMDb data
        $this->actingAs($admin)
            ->getJson(route('admin.omdb.import', ['imdb_id' => 'tt9990002']))
            ->assertOk()
            ->assertJsonPath('movie.source', MovieSource::Manual->value)
            ->assertJsonPath('movie.kinocheck_found', false)
            ->assertJsonPath('movie.duration_minutes', 105)
            ->assertJsonPath('movie.cast_names', ['Jane Doe', 'John Smith']);
    } finally {
        config()->set('cache.default', $previousStore);
        Cache::forgetDriver('database');
    }
});

it('quick-imports movie as draft with downloaded OMDb poster and casts, and rejects duplicate imdb_id', function (): void {
    Http::preventStrayRequests();
    Storage::fake('public');
    Cache::flush();
    config()->set('services.omdb.api_key', 'omdb-quick-key');

    $admin = User::factory()->admin()->create();
    $fakePosterBytes = UploadedFile::fake()->image('endgame-vertical.jpg', 300, 450)->get();

    Http::fake([
        'https://www.omdbapi.com/*i=tt4154796*' => Http::response([
            'Title' => 'Avengers: Endgame',
            'Year' => '2019',
            'Released' => '26 Apr 2019',
            'Runtime' => '181 min',
            'Genre' => 'Action, Adventure',
            'Actors' => 'Robert Downey Jr., Chris Evans',
            'Plot' => 'After the devastating events of Infinity War.',
            'Poster' => 'https://m.media-amazon.com/images/endgame.jpg',
            'imdbID' => 'tt4154796',
            'Response' => 'True',
        ]),
        'https://api.kinocheck.com/movies*imdb_id=tt4154796*' => Http::response([
            'id' => 'ly4',
            'tmdb_id' => 299534,
            'imdb_id' => 'tt4154796',
            'title' => 'Avengers: Endgame',
            'trailer' => [
                'youtube_video_id' => 'QDd3GilVvAU',
                'thumbnail' => 'https://cdn.kinocheck.com/i/6tsn74sz2l.jpg',
                'genres' => ['Sci-Fi'],
            ],
        ]),
        'https://m.media-amazon.com/images/endgame.jpg' => Http::response($fakePosterBytes, 200, [
            'Content-Type' => 'image/jpeg',
        ]),
    ]);

    $this->actingAs($admin)
        ->postJson(route('admin.omdb.quick-import'), [
            'imdb_id' => 'tt4154796',
        ])
        ->assertCreated()
        ->assertJsonPath('kinocheck_found', true)
        ->assertJsonPath('movie.imdb_id', 'tt4154796')
        ->assertJsonPath('movie.tmdb_id', 299534)
        ->assertJsonPath('movie.kinocheck_id', 'ly4')
        ->assertJsonPath('movie.status', MovieStatus::Draft->value)
        ->assertJsonPath('movie.casts_count', 2);

    $movie = Movie::query()->where('imdb_id', 'tt4154796')->with('movieCasts')->firstOrFail();

    expect($movie->source)->toBe(MovieSource::KinoCheck)
        ->and($movie->status)->toBe(MovieStatus::Draft)
        ->and($movie->tmdb_id)->toBe(299534)
        ->and($movie->duration_minutes)->toBe(181)
        ->and($movie->genres)->toBe(['Action', 'Adventure', 'Sci-Fi'])
        ->and($movie->poster_path)->not->toBeNull()
        ->and($movie->movieCasts->pluck('actor_name')->all())->toBe(['Robert Downey Jr.', 'Chris Evans']);

    Storage::disk('public')->assertExists((string) $movie->poster_path);

    // Duplicate imdb_id must be rejected with 422 without making outbound requests
    $recordedCountBeforeDuplicate = count(Http::recorded());

    $this->actingAs($admin)
        ->postJson(route('admin.omdb.quick-import'), [
            'imdb_id' => 'TT4154796',
        ])
        ->assertStatus(422)
        ->assertJsonPath('existing_movie_id', $movie->id);

    expect(count(Http::recorded()))->toBe($recordedCountBeforeDuplicate);
});

it('falls back safely when remote poster download fails or returns invalid content', function (): void {
    Http::preventStrayRequests();
    Storage::fake('public');
    Cache::flush();
    config()->set('services.omdb.api_key', 'omdb-fallback-key');

    $admin = User::factory()->admin()->create();
    $storage = app(MediaStorageService::class);

    Http::fake([
        'https://example.com/bad-html.jpg' => Http::response('<html>Not an image</html>', 200, ['Content-Type' => 'text/html']),
        'https://example.com/too-large.jpg' => Http::response('abc', 200, ['Content-Length' => (string) (3 * 1024 * 1024)]),
        'https://example.com/error.jpg' => Http::response('Error', 500),
        'https://www.omdbapi.com/*i=tt7778889*' => Http::response([
            'Title' => 'Fallback Poster Movie',
            'Year' => '2025',
            'Released' => '01 Mar 2025',
            'Runtime' => '112 min',
            'Genre' => 'Action',
            'Actors' => 'Actor One',
            'Plot' => 'Movie with broken remote poster URL.',
            'Poster' => 'https://example.com/bad-html.jpg',
            'imdbID' => 'tt7778889',
            'Response' => 'True',
        ]),
        'https://api.kinocheck.com/movies*imdb_id=tt7778889*' => Http::response([
            'id' => 'fbk1',
            'tmdb_id' => 998877,
            'imdb_id' => 'tt7778889',
            'title' => 'Fallback Poster Movie',
            'trailer' => [
                'youtube_video_id' => 'QDd3GilVvAU',
                'thumbnail' => 'https://cdn.kinocheck.com/i/fallback-thumb.jpg',
            ],
        ]),
    ]);

    expect($storage->storePublicFromUrl('ftp://example.com/poster.jpg', 'movies/posters'))->toBeNull()
        ->and($storage->storePublicFromUrl('https://example.com/bad-html.jpg', 'movies/posters'))->toBeNull()
        ->and($storage->storePublicFromUrl('https://example.com/too-large.jpg', 'movies/posters'))->toBeNull()
        ->and($storage->storePublicFromUrl('https://example.com/error.jpg', 'movies/posters'))->toBeNull();

    $this->actingAs($admin)
        ->postJson(route('admin.omdb.quick-import'), [
            'imdb_id' => 'tt7778889',
        ])
        ->assertCreated()
        ->assertJsonPath('movie.poster_path', null)
        ->assertJsonPath('movie.poster_url', 'https://cdn.kinocheck.com/i/fallback-thumb.jpg');
});

it('stores imdb_id, tmdb_id, downloads remote_poster_url on movie store/update, enforces unique imdb_id, and exposes them in admin catalog', function (): void {
    Http::preventStrayRequests();
    Storage::fake('public');
    $this->withoutVite();

    $admin = User::factory()->admin()->create();
    $fakePosterBytes = UploadedFile::fake()->image('remote-poster.png', 300, 450)->get();

    Http::fake([
        'https://m.media-amazon.com/images/dune2.png' => Http::response($fakePosterBytes, 200, [
            'Content-Type' => 'image/png',
        ]),
    ]);

    // Publish directly as now_playing using remote_poster_url without file upload
    $this->actingAs($admin)
        ->post(route('admin.movies.store'), [
            'source' => MovieSource::KinoCheck->value,
            'kinocheck_id' => 'dune2',
            'tmdb_id' => 693134,
            'imdb_id' => 'TT15239678',
            'remote_poster_url' => 'https://m.media-amazon.com/images/dune2.png',
            'title' => 'Dune: Part Two',
            'release_year' => 2024,
            'duration_minutes' => 166,
            'synopsis' => 'Paul Atreides unites with Chani and the Fremen.',
            'trailer_youtube_id' => 'Way9Dexny3w',
            'trailer_thumbnail_url' => 'https://cdn.kinocheck.com/i/dune2.jpg',
            'status' => MovieStatus::NowPlaying->value,
        ])
        ->assertRedirect(route('admin.movies.index'));

    $movie = Movie::query()->where('imdb_id', 'tt15239678')->firstOrFail();

    expect($movie->tmdb_id)->toBe(693134)
        ->and($movie->imdb_id)->toBe('tt15239678')
        ->and($movie->poster_path)->not->toBeNull();

    Storage::disk('public')->assertExists((string) $movie->poster_path);

    // Duplicate imdb_id rejected on admin.movies.store
    $this->actingAs($admin)
        ->post(route('admin.movies.store'), [
            'source' => MovieSource::Manual->value,
            'imdb_id' => 'tt15239678',
            'title' => 'Duplicate Dune',
            'status' => MovieStatus::Draft->value,
        ])
        ->assertInvalid(['imdb_id']);

    // Invalid imdb_id format rejected
    $this->actingAs($admin)
        ->post(route('admin.movies.store'), [
            'source' => MovieSource::Manual->value,
            'imdb_id' => 'invalid-imdb',
            'title' => 'Bad IMDb Format',
            'status' => MovieStatus::Draft->value,
        ])
        ->assertInvalid(['imdb_id']);

    // Updating the same movie with its own imdb_id succeeds
    $this->actingAs($admin)
        ->put(route('admin.movies.update', $movie), [
            'source' => MovieSource::KinoCheck->value,
            'kinocheck_id' => 'dune2',
            'tmdb_id' => 693134,
            'imdb_id' => 'tt15239678',
            'title' => 'Dune: Part Two Updated',
            'duration_minutes' => 167,
            'synopsis' => 'Sinopsis diperbarui.',
            'status' => MovieStatus::NowPlaying->value,
        ])
        ->assertRedirect(route('admin.movies.index'));

    // Admin catalog index searches by imdb_id and includes imdb_id & tmdb_id
    $this->actingAs($admin)
        ->get(route('admin.movies.index', ['search' => 'tt15239678']))
        ->assertOk()
        ->assertInertia(fn (Assert $page): Assert => $page
            ->component('admin/movies/Index')
            ->has('movies.data', 1)
            ->where('movies.data.0.imdb_id', 'tt15239678')
            ->where('movies.data.0.tmdb_id', 693134)
            ->where('movies.data.0.title', 'Dune: Part Two Updated')
        );
});

it('falls back safely when KinoCheck returns HTTP 429 during smart import and keeps database cache free of PHP objects', function (): void {
    Http::preventStrayRequests();

    $previousStore = config('cache.default');
    config()->set('cache.default', 'database');
    Cache::forgetDriver('database');
    Cache::store('database')->flush();
    config()->set('services.omdb.api_key', 'omdb-429-key');

    try {
        $admin = User::factory()->admin()->create();

        Http::fake([
            'https://www.omdbapi.com/*s=Interstellar*' => Http::response([
                'Search' => [
                    [
                        'Title' => 'Interstellar',
                        'Year' => '2014',
                        'imdbID' => 'tt0816692',
                        'Type' => 'movie',
                        'Poster' => 'https://m.media-amazon.com/images/interstellar.jpg',
                    ],
                ],
                'totalResults' => '1',
                'Response' => 'True',
            ]),
            'https://www.omdbapi.com/*i=tt0816692*' => Http::response([
                'Title' => 'Interstellar',
                'Year' => '2014',
                'Released' => '07 Nov 2014',
                'Runtime' => '169 min',
                'Genre' => 'Adventure, Drama, Sci-Fi',
                'Actors' => 'Matthew McConaughey, Anne Hathaway',
                'Plot' => 'When Earth becomes uninhabitable in the future, a farmer and ex-NASA pilot is tasked to pilot a spacecraft.',
                'Poster' => 'https://m.media-amazon.com/images/interstellar.jpg',
                'imdbID' => 'tt0816692',
                'Response' => 'True',
            ]),
            'https://api.kinocheck.com/movies*imdb_id=tt0816692*' => Http::response([
                'error' => 'Too Many Requests',
            ], 429),
            'https://www.omdbapi.com/*i=tt0133093*' => Http::response([
                'Title' => 'The Matrix',
                'Year' => '1999',
                'Released' => '31 Mar 1999',
                'Runtime' => '136 min',
                'Genre' => 'Action, Sci-Fi',
                'Actors' => 'Keanu Reeves, Laurence Fishburne',
                'Plot' => 'A computer hacker learns from mysterious rebels about the true nature of his reality.',
                'Poster' => 'https://m.media-amazon.com/images/matrix.jpg',
                'imdbID' => 'tt0133093',
                'Response' => 'True',
            ]),
        ]);

        // Search populates serialized database cache with plain arrays only
        $this->actingAs($admin)
            ->getJson(route('admin.omdb.search', ['query' => 'Interstellar']))
            ->assertOk()
            ->assertJsonPath('items.0.imdb_id', 'tt0816692');

        // Smart import tolerates KinoCheck HTTP 429 and activates KinoCheck cooldown
        $this->actingAs($admin)
            ->getJson(route('admin.omdb.import', ['imdb_id' => 'tt0816692']))
            ->assertOk()
            ->assertJsonPath('movie.source', MovieSource::Manual->value)
            ->assertJsonPath('movie.kinocheck_found', false)
            ->assertJsonPath('movie.duration_minutes', 169)
            ->assertJsonPath('movie.omdb_poster_url', 'https://m.media-amazon.com/images/interstellar.jpg');

        expect(Cache::store('database')->get(KinoCheckClient::RATE_LIMIT_CACHE_KEY))->toBeTrue();

        // Subsequent smart import skips KinoCheck during cooldown and still succeeds with OMDb
        $this->actingAs($admin)
            ->getJson(route('admin.omdb.import', ['imdb_id' => 'tt0133093']))
            ->assertOk()
            ->assertJsonPath('movie.title', 'The Matrix')
            ->assertJsonPath('movie.kinocheck_found', false);

        Http::assertNotSent(fn (Request $request): bool => str_contains($request->url(), 'api.kinocheck.com')
            && str_contains($request->url(), 'tt0133093'));

        // Verify every raw serialized database cache row unserializes safely with allowed_classes=false
        $rawCacheRows = DB::table('cache')->get(['key', 'value']);
        expect($rawCacheRows)->not->toBeEmpty();

        foreach ($rawCacheRows as $row) {
            $unserialized = @unserialize((string) $row->value, ['allowed_classes' => false]);
            expect($unserialized)->not->toBeInstanceOf(__PHP_Incomplete_Class::class);
        }
    } finally {
        config()->set('cache.default', $previousStore);
        Cache::forgetDriver('database');
    }
});
