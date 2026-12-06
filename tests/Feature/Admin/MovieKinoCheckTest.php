<?php

use App\Enums\MovieSource;
use App\Enums\MovieStatus;
use App\Enums\ShowtimeStatus;
use App\Models\Cinema;
use App\Models\Movie;
use App\Models\MovieCast;
use App\Models\Showtime;
use App\Models\Studio;
use App\Models\User;
use App\Services\KinoCheck\KinoCheckClient;
use App\Services\Storage\MediaStorageService;
use Illuminate\Http\Client\Request;
use Illuminate\Http\UploadedFile;
use Illuminate\Support\Facades\Cache;
use Illuminate\Support\Facades\Http;
use Illuminate\Support\Facades\Storage;
use Inertia\Testing\AssertableInertia as Assert;

it('restricts admin movie and kinocheck routes to admin users', function (): void {
    $customer = User::factory()->customer()->create();

    $this->getJson(route('admin.kinocheck.trailers'))->assertUnauthorized();

    $this->actingAs($customer)->get(route('admin.movies.index'))->assertForbidden();
    $this->actingAs($customer)->get(route('admin.movies.create'))->assertForbidden();
    $this->actingAs($customer)->post(route('admin.movies.store'), [])->assertForbidden();
    $this->actingAs($customer)->getJson(route('admin.kinocheck.trailers'))->assertForbidden();
    $this->actingAs($customer)->getJson(route('admin.kinocheck.lookup', ['by' => 'tmdb_id', 'query' => '359724']))->assertForbidden();
});

it('fetches trending trailers and filters only movie resources from latest trailers', function (): void {
    Http::preventStrayRequests();
    Cache::flush();

    $admin = User::factory()->admin()->create();
    Movie::factory()->create([
        'source' => MovieSource::KinoCheck,
        'kinocheck_id' => 'afx',
        'title' => 'Ford v Ferrari',
    ]);

    Http::fake([
        'https://api.kinocheck.com/trailers/trending*' => Http::response([
            '0' => [
                'id' => 'tr-1',
                'youtube_video_id' => 'zyYgDtY2AMY',
                'youtube_thumbnail' => 'https://i.ytimg.com/vi/zyYgDtY2AMY/maxresdefault.jpg',
                'genres' => ['Action', 'Drama'],
                'title' => 'Ford v Ferrari Trailer',
                'resource' => [
                    'type' => 'movie',
                    'id' => 'afx',
                    'tmdb_id' => 359724,
                    'imdb_id' => 'tt1950186',
                    'title' => 'Ford v Ferrari',
                    'release_year' => 2019,
                    'release_date' => '2019-11-15',
                ],
            ],
            '1' => [
                'id' => 'tr-2',
                'youtube_video_id' => 'abc12345678',
                'youtube_thumbnail' => 'https://i.ytimg.com/vi/abc12345678/maxresdefault.jpg',
                'genres' => ['Sci-Fi'],
                'title' => 'Dune Trailer',
                'resource' => [
                    'type' => 'movie',
                    'id' => 'dune2',
                    'tmdb_id' => 693134,
                    'imdb_id' => 'tt15239678',
                    'title' => 'Dune: Part Two',
                    'release_year' => 2024,
                ],
            ],
            '_metadata' => [
                'page' => 1,
                'limit' => 20,
                'total_count' => 2,
            ],
        ]),
        'https://api.kinocheck.com/trailers/latest*' => Http::response([
            '0' => [
                'youtube_video_id' => 'show1234567',
                'title' => 'TV Show Trailer',
                'genres' => ['Drama'],
                'resource' => [
                    'type' => 'show',
                    'id' => 'shw1',
                    'title' => 'Some Series',
                ],
            ],
            '1' => [
                'youtube_video_id' => 'mov12345678',
                'youtube_thumbnail' => 'https://i.ytimg.com/vi/mov12345678/hqdefault.jpg',
                'title' => 'Latest Movie',
                'genres' => ['Thriller'],
                'resource' => [
                    'type' => 'movie',
                    'id' => 'mov1',
                    'tmdb_id' => 111222,
                    'title' => 'Latest Movie',
                    'release_year' => 2026,
                ],
            ],
            '_metadata' => ['page' => 1, 'limit' => 20],
        ]),
    ]);

    $this->actingAs($admin)
        ->getJson(route('admin.kinocheck.trailers', ['feed' => 'trending']))
        ->assertOk()
        ->assertJsonCount(2, 'items')
        ->assertJsonPath('items.0.kinocheck_id', 'afx')
        ->assertJsonPath('items.0.already_imported', true)
        ->assertJsonPath('items.1.kinocheck_id', 'dune2')
        ->assertJsonPath('items.1.already_imported', false);

    $this->actingAs($admin)
        ->getJson(route('admin.kinocheck.trailers', ['feed' => 'latest']))
        ->assertOk()
        ->assertJsonCount(1, 'items')
        ->assertJsonPath('items.0.kinocheck_id', 'mov1')
        ->assertJsonPath('items.0.title', 'Latest Movie');
});

it('looks up movies by tmdb_id and imdb_id and sends api key header when configured', function (): void {
    Http::preventStrayRequests();
    Cache::flush();
    config()->set('services.kinocheck.api_key', 'secret-kc-key');

    $admin = User::factory()->admin()->create();

    Http::fake([
        'https://api.kinocheck.com/movies*tmdb_id=359724*' => Http::response([
            'id' => 'afx',
            'type' => 'movie',
            'tmdb_id' => 359724,
            'imdb_id' => 'tt1950186',
            'title' => 'Ford v Ferrari',
            'release_year' => 2019,
            'release_date' => '2019-11-15',
            'url' => 'https://kinocheck.com/movie/afx/ford-v-ferrari',
            'trailer' => [
                'youtube_video_id' => 'zyYgDtY2AMY',
                'youtube_thumbnail' => 'https://i.ytimg.com/vi/zyYgDtY2AMY/maxresdefault.jpg',
                'url' => 'https://www.youtube.com/watch?v=zyYgDtY2AMY',
                'genres' => ['Action', 'Drama', 'Biography'],
            ],
        ]),
        'https://api.kinocheck.com/movies*imdb_id=tt1950186*' => Http::response([
            'id' => 'afx',
            'type' => 'movie',
            'tmdb_id' => 359724,
            'imdb_id' => 'tt1950186',
            'title' => 'Ford v Ferrari',
            'release_year' => 2019,
            'release_date' => '2019-11-15',
            'trailer' => [
                'youtube_video_id' => 'zyYgDtY2AMY',
                'youtube_thumbnail' => 'https://i.ytimg.com/vi/zyYgDtY2AMY/maxresdefault.jpg',
                'genres' => ['Action', 'Drama'],
            ],
        ]),
    ]);

    $this->actingAs($admin)
        ->getJson(route('admin.kinocheck.lookup', ['by' => 'tmdb_id', 'query' => '359724']))
        ->assertOk()
        ->assertJsonPath('movie.kinocheck_id', 'afx')
        ->assertJsonPath('movie.tmdb_id', 359724)
        ->assertJsonPath('movie.imdb_id', 'tt1950186')
        ->assertJsonPath('movie.title', 'Ford v Ferrari')
        ->assertJsonPath('movie.release_year', 2019)
        ->assertJsonPath('movie.release_date', '2019-11-15')
        ->assertJsonPath('movie.trailer_youtube_id', 'zyYgDtY2AMY')
        ->assertJsonPath('movie.genres', ['Action', 'Drama', 'Biography']);

    $this->actingAs($admin)
        ->getJson(route('admin.kinocheck.lookup', ['by' => 'imdb_id', 'query' => 'tt1950186']))
        ->assertOk()
        ->assertJsonPath('movie.kinocheck_id', 'afx');

    Http::assertSent(function (Request $request): bool {
        return $request->hasHeader('X-Api-Key', 'secret-kc-key')
            && str_contains($request->url(), 'language=en')
            && str_contains($request->url(), 'categories=Trailer');
    });
});

it('handles kinocheck HTTP 200 error payload quirk as not found fallback without caching error', function (): void {
    Http::preventStrayRequests();
    Cache::flush();

    $admin = User::factory()->admin()->create();

    Http::fake([
        'https://api.kinocheck.com/movies*' => Http::response([
            'error' => 'Error',
            'message' => 'movie not found',
            'path' => '/movies?tmdb_id=99999999',
        ], 200),
    ]);

    $this->actingAs($admin)
        ->getJson(route('admin.kinocheck.lookup', ['by' => 'tmdb_id', 'query' => '99999999']))
        ->assertNotFound()
        ->assertJsonPath('fallback_manual', true)
        ->assertJsonPath('not_found', true);

    expect(Cache::has('kinocheck:movie:tmdb_id:99999999:en'))->toBeFalse();
});

it('activates HTTP 429 circuit breaker for 15 minutes and skips subsequent outbound requests', function (): void {
    Http::preventStrayRequests();
    Cache::flush();

    $admin = User::factory()->admin()->create();

    Http::fake([
        'https://api.kinocheck.com/*' => Http::response(['message' => 'Too Many Requests'], 429),
    ]);

    $this->actingAs($admin)
        ->getJson(route('admin.kinocheck.lookup', ['by' => 'tmdb_id', 'query' => '359724']))
        ->assertStatus(429)
        ->assertJsonPath('fallback_manual', true)
        ->assertJsonPath('rate_limited', true);

    expect(Cache::get(KinoCheckClient::RATE_LIMIT_CACHE_KEY))->toBeTrue();

    // Second call must hit circuit breaker immediately without another HTTP call.
    $this->actingAs($admin)
        ->getJson(route('admin.kinocheck.trailers', ['feed' => 'trending']))
        ->assertStatus(429)
        ->assertJsonPath('fallback_manual', true)
        ->assertJsonPath('rate_limited', true);

    Http::assertSentCount(1);
});

it('retries once on connection failure or 5xx and returns graceful manual fallback on persistent timeout', function (): void {
    Http::preventStrayRequests();
    Cache::flush();

    $admin = User::factory()->admin()->create();

    Http::fake([
        'https://api.kinocheck.com/trailers/trending*' => Http::failedConnection('Connection timed out'),
        'https://api.kinocheck.com/movies*' => Http::sequence()
            ->push(['message' => 'Upstream Error'], 500)
            ->push([
                'id' => 'retry-ok',
                'tmdb_id' => 550,
                'title' => 'Fight Club',
                'release_year' => 1999,
                'trailer' => ['youtube_video_id' => 'qtRKdVHc-cE', 'genres' => ['Drama']],
            ], 200),
    ]);

    $this->actingAs($admin)
        ->getJson(route('admin.kinocheck.trailers', ['feed' => 'trending']))
        ->assertStatus(504)
        ->assertJsonPath('fallback_manual', true);

    // 2 attempts for failedConnection (initial + 1 retry)
    Http::assertSentCount(2);

    // 500 followed by 200 succeeds on retry
    $this->actingAs($admin)
        ->getJson(route('admin.kinocheck.lookup', ['by' => 'tmdb_id', 'query' => '550']))
        ->assertOk()
        ->assertJsonPath('movie.title', 'Fight Club');
});

it('caches kinocheck list and movie responses across repeated requests', function (): void {
    Http::preventStrayRequests();
    Cache::flush();

    $admin = User::factory()->admin()->create();

    Http::fake([
        'https://api.kinocheck.com/trailers/trending*' => Http::response([
            '0' => [
                'youtube_video_id' => 'zyYgDtY2AMY',
                'genres' => ['Action'],
                'resource' => ['type' => 'movie', 'id' => 'afx', 'title' => 'Ford v Ferrari'],
            ],
        ]),
        'https://api.kinocheck.com/movies*' => Http::response([
            'id' => 'afx',
            'tmdb_id' => 359724,
            'title' => 'Ford v Ferrari',
            'release_year' => 2019,
            'trailer' => ['youtube_video_id' => 'zyYgDtY2AMY', 'genres' => ['Action']],
        ]),
    ]);

    $this->actingAs($admin)->getJson(route('admin.kinocheck.trailers', ['feed' => 'trending']))->assertOk();
    $this->actingAs($admin)->getJson(route('admin.kinocheck.trailers', ['feed' => 'trending']))->assertOk();

    $this->actingAs($admin)->getJson(route('admin.kinocheck.lookup', ['by' => 'tmdb_id', 'query' => '359724']))->assertOk();
    $this->actingAs($admin)->getJson(route('admin.kinocheck.lookup', ['by' => 'tmdb_id', 'query' => '359724']))->assertOk();

    Http::assertSentCount(2);
});

it('allows saving draft or coming_soon without local fields, but rejects now_playing when synopsis, duration, or poster is missing', function (): void {
    Storage::fake('public');
    $admin = User::factory()->admin()->create();

    // Draft without synopsis, duration, or poster passes
    $this->actingAs($admin)
        ->post(route('admin.movies.store'), [
            'source' => MovieSource::KinoCheck->value,
            'kinocheck_id' => 'afx',
            'tmdb_id' => 359724,
            'title' => 'Ford v Ferrari',
            'status' => MovieStatus::Draft->value,
        ])
        ->assertRedirect(route('admin.movies.index'));

    $draftMovie = Movie::query()->where('kinocheck_id', 'afx')->firstOrFail();
    expect($draftMovie->status)->toBe(MovieStatus::Draft)
        ->and($draftMovie->synopsis)->toBeNull()
        ->and($draftMovie->duration_minutes)->toBeNull()
        ->and($draftMovie->poster_path)->toBeNull();

    // Coming Soon without synopsis, duration, or poster passes
    $this->actingAs($admin)
        ->post(route('admin.movies.store'), [
            'source' => MovieSource::Manual->value,
            'title' => 'Film Segera Tayang',
            'status' => MovieStatus::ComingSoon->value,
        ])
        ->assertRedirect(route('admin.movies.index'));

    // Now Playing without synopsis, duration_minutes, or poster MUST fail
    $this->actingAs($admin)
        ->post(route('admin.movies.store'), [
            'source' => MovieSource::Manual->value,
            'title' => 'Film Belum Lengkap',
            'duration_minutes' => 0,
            'synopsis' => '',
            'status' => MovieStatus::NowPlaying->value,
        ])
        ->assertInvalid(['synopsis', 'duration_minutes', 'poster']);

    expect(Movie::query()->where('title', 'Film Belum Lengkap')->exists())->toBeFalse();

    // Updating draft to now_playing still fails if poster is missing
    $this->actingAs($admin)
        ->put(route('admin.movies.update', $draftMovie), [
            'source' => MovieSource::KinoCheck->value,
            'kinocheck_id' => 'afx',
            'title' => 'Ford v Ferrari',
            'duration_minutes' => 152,
            'synopsis' => 'Kisah nyata Carroll Shelby dan Ken Miles.',
            'status' => MovieStatus::NowPlaying->value,
        ])
        ->assertInvalid(['poster']);

    // Uploading poster makes transition to now_playing succeed
    $this->actingAs($admin)
        ->put(route('admin.movies.update', $draftMovie), [
            'source' => MovieSource::KinoCheck->value,
            'kinocheck_id' => 'afx',
            'title' => 'Ford v Ferrari',
            'duration_minutes' => 152,
            'synopsis' => 'Kisah nyata Carroll Shelby dan Ken Miles.',
            'poster' => UploadedFile::fake()->image('poster.jpg', 400, 600),
            'status' => MovieStatus::NowPlaying->value,
        ])
        ->assertRedirect(route('admin.movies.index'));

    $draftMovie->refresh();
    expect($draftMovie->status)->toBe(MovieStatus::NowPlaying)
        ->and($draftMovie->poster_path)->not->toBeNull();
    Storage::disk('public')->assertExists((string) $draftMovie->poster_path);
});

it('supports full manual movie CRUD with poster, cast avatars, old media cleanup, and showtime delete guard', function (): void {
    Storage::fake('public');
    $this->withoutVite();

    $admin = User::factory()->admin()->create();

    $this->actingAs($admin)
        ->get(route('admin.movies.create'))
        ->assertOk()
        ->assertInertia(fn (Assert $page) => $page
            ->component('admin/movies/Form')
            ->where('movie', null)
        );

    $initialPoster = UploadedFile::fake()->image('poster-1.png', 500, 750);
    $initialAvatar = UploadedFile::fake()->image('cast-1.webp', 200, 200);

    $this->actingAs($admin)
        ->post(route('admin.movies.store'), [
            'source' => MovieSource::Manual->value,
            'title' => 'Film Manual Nusantara',
            'release_year' => 2026,
            'release_date' => '2026-12-07',
            'duration_minutes' => 118,
            'synopsis' => 'Sinopsis lengkap film manual untuk penayangan reguler dan VIP.',
            'genres' => ['Drama', 'Action'],
            'trailer_youtube_id' => 'https://youtu.be/dQw4w9WgXcQ',
            'poster' => $initialPoster,
            'status' => MovieStatus::NowPlaying->value,
            'casts' => [
                [
                    'actor_name' => 'Reza Rahadian',
                    'role_name' => 'Arga',
                    'avatar' => $initialAvatar,
                ],
                [
                    'actor_name' => 'Marissa Anita',
                    'role_name' => 'Nadia',
                ],
            ],
        ])
        ->assertRedirect(route('admin.movies.index'));

    $movie = Movie::query()->where('title', 'Film Manual Nusantara')->with('movieCasts')->firstOrFail();
    $firstCast = $movie->movieCasts->firstWhere('actor_name', 'Reza Rahadian');
    $oldPosterPath = (string) $movie->poster_path;
    $oldAvatarPath = (string) $firstCast?->avatar_path;

    expect($movie->source)->toBe(MovieSource::Manual)
        ->and($movie->trailer_youtube_id)->toBe('dQw4w9WgXcQ')
        ->and($movie->genres)->toBe(['Drama', 'Action'])
        ->and($movie->movieCasts)->toHaveCount(2);

    Storage::disk('public')->assertExists($oldPosterPath);
    Storage::disk('public')->assertExists($oldAvatarPath);

    // Index page displays created movie
    $this->actingAs($admin)
        ->get(route('admin.movies.index', ['search' => 'Nusantara']))
        ->assertOk()
        ->assertInertia(fn (Assert $page) => $page
            ->component('admin/movies/Index')
            ->has('movies.data', 1)
            ->where('movies.data.0.title', 'Film Manual Nusantara')
        );

    // Edit page loads movie + casts
    $this->actingAs($admin)
        ->get(route('admin.movies.edit', $movie))
        ->assertOk()
        ->assertInertia(fn (Assert $page) => $page
            ->component('admin/movies/Form')
            ->where('movie.id', $movie->id)
            ->has('movie.casts', 2)
        );

    // Update replaces poster & avatar and removes second cast -> old files deleted
    $newPoster = UploadedFile::fake()->image('poster-2.jpg', 500, 750);
    $newAvatar = UploadedFile::fake()->image('cast-2.png', 200, 200);

    $this->actingAs($admin)
        ->put(route('admin.movies.update', $movie), [
            'source' => MovieSource::Manual->value,
            'title' => 'Film Manual Nusantara Edisi Baru',
            'duration_minutes' => 125,
            'synopsis' => 'Sinopsis yang diperbarui.',
            'genres' => ['Drama'],
            'poster' => $newPoster,
            'status' => MovieStatus::NowPlaying->value,
            'casts' => [
                [
                    'id' => $firstCast?->id,
                    'actor_name' => 'Reza Rahadian',
                    'role_name' => 'Arga Utama',
                    'avatar' => $newAvatar,
                ],
            ],
        ])
        ->assertRedirect(route('admin.movies.index'));

    $movie->refresh();
    $firstCast = MovieCast::query()->findOrFail($firstCast?->id);

    expect($movie->title)->toBe('Film Manual Nusantara Edisi Baru')
        ->and($movie->duration_minutes)->toBe(125)
        ->and($movie->movieCasts()->count())->toBe(1);

    Storage::disk('public')->assertMissing($oldPosterPath);
    Storage::disk('public')->assertMissing($oldAvatarPath);
    Storage::disk('public')->assertExists((string) $movie->poster_path);
    Storage::disk('public')->assertExists((string) $firstCast->avatar_path);

    // Movie with active showtime cannot be deleted
    $showtime = Showtime::factory()->create(['movie_id' => $movie->id]);

    $this->actingAs($admin)
        ->delete(route('admin.movies.destroy', $movie))
        ->assertRedirect()
        ->assertSessionHas('error');

    $this->assertModelExists($movie);

    // Removing showtime allows deletion and cleans up files
    $showtime->delete();
    $currentPosterPath = (string) $movie->poster_path;
    $currentAvatarPath = (string) $firstCast->avatar_path;

    $this->actingAs($admin)
        ->delete(route('admin.movies.destroy', $movie))
        ->assertRedirect(route('admin.movies.index'))
        ->assertSessionHas('success');

    $this->assertModelMissing($movie);
    Storage::disk('public')->assertMissing($currentPosterPath);
    Storage::disk('public')->assertMissing($currentAvatarPath);
});

it('rejects oversized poster (> 2MB) and cast avatar (> 1MB)', function (): void {
    Storage::fake('public');
    $admin = User::factory()->admin()->create();

    $oversizedPoster = UploadedFile::fake()->create('huge-poster.jpg', 2500, 'image/jpeg');
    $oversizedAvatar = UploadedFile::fake()->create('huge-avatar.png', 1500, 'image/png');

    $this->actingAs($admin)
        ->post(route('admin.movies.store'), [
            'source' => MovieSource::Manual->value,
            'title' => 'Film File Terlalu Besar',
            'duration_minutes' => 100,
            'synopsis' => 'Sinopsis valid.',
            'poster' => $oversizedPoster,
            'status' => MovieStatus::NowPlaying->value,
            'casts' => [
                [
                    'actor_name' => 'Aktor Uji',
                    'avatar' => $oversizedAvatar,
                ],
            ],
        ])
        ->assertInvalid(['poster', 'casts.0.avatar']);
});

it('resolves Movie::poster_url with priority poster_path > trailer_thumbnail_url > youtube fallback > null', function (): void {
    Storage::fake('public');

    $withAll = Movie::factory()->make([
        'poster_path' => 'movies/posters/custom.jpg',
        'trailer_thumbnail_url' => 'https://i.ytimg.com/vi/zyYgDtY2AMY/maxresdefault.jpg',
        'trailer_youtube_id' => 'zyYgDtY2AMY',
    ]);

    expect($withAll->poster_url)->toBe(MediaStorageService::resolvePublicUrl('movies/posters/custom.jpg'));

    $withApiThumbnailOnly = Movie::factory()->make([
        'poster_path' => null,
        'trailer_thumbnail_url' => 'https://i.ytimg.com/vi/zyYgDtY2AMY/maxresdefault.jpg',
        'trailer_youtube_id' => 'zyYgDtY2AMY',
    ]);

    expect($withApiThumbnailOnly->poster_url)->toBe('https://i.ytimg.com/vi/zyYgDtY2AMY/maxresdefault.jpg');

    $withYoutubeOnly = Movie::factory()->make([
        'poster_path' => null,
        'trailer_thumbnail_url' => null,
        'trailer_youtube_id' => 'Way9Dexny3w',
    ]);

    expect($withYoutubeOnly->poster_url)->toBe('https://i.ytimg.com/vi/Way9Dexny3w/hqdefault.jpg');

    $withNone = Movie::factory()->make([
        'poster_path' => null,
        'trailer_thumbnail_url' => null,
        'trailer_youtube_id' => null,
    ]);

    expect($withNone->poster_url)->toBeNull();
});

it('allows publishing now_playing with kinocheck trailer_thumbnail_url without poster upload and renders poster_url across admin and customer pages', function (): void {
    Storage::fake('public');
    $this->withoutVite();

    $admin = User::factory()->admin()->create();
    $cinema = Cinema::factory()->create(['is_active' => true, 'timezone' => 'Asia/Jakarta']);
    $studio = Studio::factory()->create(['cinema_id' => $cinema->id, 'is_active' => true]);

    $apiThumbnail = 'https://i.ytimg.com/vi/zyYgDtY2AMY/maxresdefault.jpg';

    // Store KinoCheck movie directly as now_playing using trailer_thumbnail_url without file upload
    $this->actingAs($admin)
        ->post(route('admin.movies.store'), [
            'source' => MovieSource::KinoCheck->value,
            'kinocheck_id' => 'afx-thumb',
            'tmdb_id' => 359724,
            'title' => 'Ford v Ferrari KinoCheck',
            'duration_minutes' => 152,
            'synopsis' => 'Film biografi balap Le Mans dengan thumbnail KinoCheck.',
            'trailer_youtube_id' => 'zyYgDtY2AMY',
            'trailer_thumbnail_url' => $apiThumbnail,
            'status' => MovieStatus::NowPlaying->value,
        ])
        ->assertRedirect(route('admin.movies.index'));

    $movie = Movie::query()->where('kinocheck_id', 'afx-thumb')->firstOrFail();

    expect($movie->status)->toBe(MovieStatus::NowPlaying)
        ->and($movie->poster_path)->toBeNull()
        ->and($movie->trailer_thumbnail_url)->toBe($apiThumbnail)
        ->and($movie->poster_url)->toBe($apiThumbnail);

    // Clearing trailer_thumbnail_url without uploading a poster file must fail now_playing validation
    $this->actingAs($admin)
        ->put(route('admin.movies.update', $movie), [
            'source' => MovieSource::KinoCheck->value,
            'kinocheck_id' => 'afx-thumb',
            'title' => 'Ford v Ferrari KinoCheck',
            'duration_minutes' => 152,
            'synopsis' => 'Film biografi balap Le Mans dengan thumbnail KinoCheck.',
            'trailer_thumbnail_url' => '',
            'status' => MovieStatus::NowPlaying->value,
        ])
        ->assertInvalid(['poster']);

    // Partial update omitting trailer_thumbnail_url keeps existing thumbnail and succeeds
    $this->actingAs($admin)
        ->put(route('admin.movies.update', $movie), [
            'source' => MovieSource::KinoCheck->value,
            'kinocheck_id' => 'afx-thumb',
            'title' => 'Ford v Ferrari KinoCheck',
            'duration_minutes' => 153,
            'synopsis' => 'Sinopsis diperbarui.',
            'status' => MovieStatus::NowPlaying->value,
        ])
        ->assertRedirect(route('admin.movies.index'));

    $movie->refresh();
    expect($movie->poster_url)->toBe($apiThumbnail)
        ->and($movie->duration_minutes)->toBe(153);

    // Active showtime so movie appears on BookingHome as activeMovie
    Showtime::factory()->create([
        'movie_id' => $movie->id,
        'studio_id' => $studio->id,
        'show_date' => now()->addDay()->toDateString(),
        'starts_at' => now()->addDay()->setTime(12, 0),
        'ends_at' => now()->addDay()->setTime(14, 50),
        'status' => ShowtimeStatus::Active,
    ]);

    // Admin index shows API thumbnail as poster_url
    $this->actingAs($admin)
        ->get(route('admin.movies.index', ['search' => 'Ford v Ferrari KinoCheck']))
        ->assertOk()
        ->assertInertia(fn (Assert $page): Assert => $page
            ->component('admin/movies/Index')
            ->where('movies.data.0.poster_url', $apiThumbnail)
        );

    // Customer BookingHome shows API thumbnail as activeMovie.poster_url and movies.0.poster_url
    $this->get(route('home'))
        ->assertOk()
        ->assertInertia(fn (Assert $page): Assert => $page
            ->component('customer/BookingHome')
            ->where('activeMovie.id', $movie->id)
            ->where('activeMovie.poster_url', $apiThumbnail)
            ->where('movies.0.poster_url', $apiThumbnail)
        );

    // Customer Movies catalog shows API thumbnail
    $this->get(route('movies.index'))
        ->assertOk()
        ->assertInertia(fn (Assert $page): Assert => $page
            ->component('customer/Movies')
            ->loadDeferredProps(fn (Assert $reload): Assert => $reload
                ->where('movies.0.id', $movie->id)
                ->where('movies.0.poster_url', $apiThumbnail)
            )
        );

    // Customer Search shows API thumbnail
    $this->get(route('movies.search', ['q' => 'KinoCheck']))
        ->assertOk()
        ->assertInertia(fn (Assert $page): Assert => $page
            ->component('customer/Search')
            ->where('movies.0.id', $movie->id)
            ->where('movies.0.poster_url', $apiThumbnail)
        );

    // Uploading custom poster overrides API thumbnail; removing custom poster reverts back to API thumbnail
    $customPoster = UploadedFile::fake()->image('custom-poster.jpg', 400, 600);

    $this->actingAs($admin)
        ->put(route('admin.movies.update', $movie), [
            'source' => MovieSource::KinoCheck->value,
            'kinocheck_id' => 'afx-thumb',
            'title' => 'Ford v Ferrari KinoCheck',
            'duration_minutes' => 153,
            'synopsis' => 'Sinopsis diperbarui.',
            'trailer_thumbnail_url' => $apiThumbnail,
            'poster' => $customPoster,
            'status' => MovieStatus::NowPlaying->value,
        ])
        ->assertRedirect(route('admin.movies.index'));

    $movie->refresh();
    $storedPosterPath = (string) $movie->poster_path;
    expect($storedPosterPath)->not->toBe('')
        ->and($movie->poster_url)->toBe(MediaStorageService::resolvePublicUrl($storedPosterPath));
    Storage::disk('public')->assertExists($storedPosterPath);

    $this->actingAs($admin)
        ->put(route('admin.movies.update', $movie), [
            'source' => MovieSource::KinoCheck->value,
            'kinocheck_id' => 'afx-thumb',
            'title' => 'Ford v Ferrari KinoCheck',
            'duration_minutes' => 153,
            'synopsis' => 'Sinopsis diperbarui.',
            'trailer_thumbnail_url' => $apiThumbnail,
            'remove_poster' => true,
            'status' => MovieStatus::NowPlaying->value,
        ])
        ->assertRedirect(route('admin.movies.index'));

    $movie->refresh();
    expect($movie->poster_path)->toBeNull()
        ->and($movie->poster_url)->toBe($apiThumbnail);
    Storage::disk('public')->assertMissing($storedPosterPath);
});
