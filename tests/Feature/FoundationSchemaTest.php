<?php

use App\Actions\Admin\GenerateStudioSeatsAction;
use App\Enums\BookingStatus;
use App\Enums\MovieStatus;
use App\Enums\PaymentMethodType;
use App\Enums\SeatLockStatus;
use App\Enums\SeatSide;
use App\Enums\SeatType;
use App\Enums\UserRole;
use App\Models\Booking;
use App\Models\BookingSeat;
use App\Models\Cinema;
use App\Models\Movie;
use App\Models\PaymentMethod;
use App\Models\Seat;
use App\Models\Showtime;
use App\Models\Studio;
use App\Models\User;
use App\Services\BookingCodeGenerator;
use App\Services\Storage\MediaStorageService;
use Database\Seeders\DatabaseSeeder;
use Illuminate\Database\QueryException;
use Illuminate\Http\UploadedFile;
use Illuminate\Support\Facades\Route;
use Illuminate\Support\Facades\Storage;
use Inertia\Testing\AssertableInertia as Assert;

it('seeds default users, cinemas, studios, seats, payment methods, movies, and showtimes', function (): void {
    Storage::fake('public');

    $this->seed(DatabaseSeeder::class);

    $admin = User::query()->where('email', 'admin@cinematicket.test')->first();
    $customer = User::query()->where('email', 'customer@cinematicket.test')->first();

    expect($admin)->not->toBeNull()
        ->and($admin?->role)->toBe(UserRole::Admin)
        ->and($admin?->isAdmin())->toBeTrue()
        ->and($customer)->not->toBeNull()
        ->and($customer?->role)->toBe(UserRole::Customer)
        ->and($customer?->isCustomer())->toBeTrue();

    expect(Cinema::query()->count())->toBe(2);

    $prospectMall = Cinema::query()->where('slug', 'prospect-mall')->firstOrFail();
    $studio1 = Studio::query()->where('cinema_id', $prospectMall->id)->where('name', 'Studio 1')->firstOrFail();
    $studio2 = Studio::query()->where('cinema_id', $prospectMall->id)->where('name', 'Studio 2')->firstOrFail();

    expect($studio1->seats()->count())->toBe(132)
        ->and($studio2->seats()->count())->toBe(134)
        ->and(PaymentMethod::query()->active()->count())->toBe(3)
        ->and(PaymentMethod::query()->where('type', PaymentMethodType::Qris)->exists())->toBeTrue()
        ->and(Movie::query()->where('status', MovieStatus::NowPlaying)->count())->toBe(2)
        ->and(Showtime::query()->count())->toBeGreaterThanOrEqual(27);
});

it('generates 132 seats with inset first row and 134 seats with full first row', function (): void {
    $action = app(GenerateStudioSeatsAction::class);

    $insetStudio = Studio::factory()->create([
        'r1_seats_per_side' => 8,
        'regular_seats_per_side' => 9,
        'vip_seats_per_side' => 4,
    ]);

    $fullStudio = Studio::factory()->fullFirstRow()->create();

    $insetCount = $action->handle($insetStudio);
    $fullCount = $action->handle($fullStudio);

    expect($insetCount)->toBe(132)
        ->and($insetStudio->fresh()?->total_seats)->toBe(132)
        ->and($fullCount)->toBe(134)
        ->and($fullStudio->fresh()?->total_seats)->toBe(134);

    $r1LeftSeat = Seat::query()->where('studio_id', $insetStudio->id)->where('seat_code', 'R1-S1')->firstOrFail();
    $r1RightSeat = Seat::query()->where('studio_id', $insetStudio->id)->where('seat_code', 'R1-S16')->firstOrFail();
    $vipRightSeat = Seat::query()->where('studio_id', $insetStudio->id)->where('seat_code', 'R8-S8')->firstOrFail();

    expect($r1LeftSeat->is_inset)->toBeTrue()
        ->and($r1LeftSeat->side)->toBe(SeatSide::Left)
        ->and($r1LeftSeat->seat_type)->toBe(SeatType::Regular)
        ->and($r1RightSeat->side)->toBe(SeatSide::Right)
        ->and($vipRightSeat->row_label)->toBe('VIP')
        ->and($vipRightSeat->row_code)->toBe('R8')
        ->and($vipRightSeat->seat_type)->toBe(SeatType::Vip)
        ->and($vipRightSeat->side)->toBe(SeatSide::Right);

    $fullR1Seat = Seat::query()->where('studio_id', $fullStudio->id)->where('seat_code', 'R1-S18')->firstOrFail();
    expect($fullR1Seat->is_inset)->toBeFalse()
        ->and($fullR1Seat->side)->toBe(SeatSide::Right);
});

it('verifies UserRole enum values and helper predicates', function (): void {
    expect(UserRole::Customer->value)->toBe('customer')
        ->and(UserRole::Admin->value)->toBe('admin');

    $customer = User::factory()->customer()->create();
    $admin = User::factory()->admin()->create();

    expect($customer->role)->toBe(UserRole::Customer)
        ->and($customer->isCustomer())->toBeTrue()
        ->and($customer->isAdmin())->toBeFalse()
        ->and($admin->role)->toBe(UserRole::Admin)
        ->and($admin->isAdmin())->toBeTrue()
        ->and($admin->isCustomer())->toBeFalse();
});

it('enforces booking_seats_active_lock_unique for active locks and allows rebooking after release', function (): void {
    $showtime = Showtime::factory()->create();
    $seat = Seat::factory()->create(['studio_id' => $showtime->studio_id]);

    $firstBooking = Booking::factory()->create([
        'showtime_id' => $showtime->id,
        'status' => BookingStatus::PendingPayment,
    ]);

    $firstLock = BookingSeat::factory()->create([
        'booking_id' => $firstBooking->id,
        'showtime_id' => $showtime->id,
        'seat_id' => $seat->id,
        'seat_code' => $seat->seat_code,
        'lock_status' => SeatLockStatus::Reserved,
        'is_active' => 1,
    ]);

    $secondBooking = Booking::factory()->create([
        'showtime_id' => $showtime->id,
        'status' => BookingStatus::PendingPayment,
    ]);

    expect(fn () => BookingSeat::factory()->create([
        'booking_id' => $secondBooking->id,
        'showtime_id' => $showtime->id,
        'seat_id' => $seat->id,
        'seat_code' => $seat->seat_code,
        'lock_status' => SeatLockStatus::Reserved,
        'is_active' => 1,
    ]))->toThrow(QueryException::class);

    $firstLock->update([
        'lock_status' => SeatLockStatus::Released,
        'is_active' => null,
    ]);

    $rebookedLock = BookingSeat::factory()->create([
        'booking_id' => $secondBooking->id,
        'showtime_id' => $showtime->id,
        'seat_id' => $seat->id,
        'seat_code' => $seat->seat_code,
        'lock_status' => SeatLockStatus::Reserved,
        'is_active' => 1,
    ]);

    $this->assertModelExists($firstLock);
    $this->assertModelExists($rebookedLock);
    expect(BookingSeat::query()->where('showtime_id', $showtime->id)->where('seat_id', $seat->id)->count())->toBe(2);
});

it('generates formatted booking and e-ticket codes and isolates public vs private media storage', function (): void {
    Storage::fake('public');
    Storage::fake('local');

    $generator = app(BookingCodeGenerator::class);
    $date = now()->setDate(2026, 12, 7);

    $bookingCode = $generator->generateBookingCode($date);
    $eticketCode = $generator->generateETicketCode($date);

    expect($bookingCode)->toMatch('/^CT-20261207-[A-Z0-9]{4}$/')
        ->and($eticketCode)->toMatch('/^ETK-20261207-[A-Z0-9]{4}$/');

    $storage = app(MediaStorageService::class);

    $posterFile = UploadedFile::fake()->image('poster.jpg', 400, 600);
    $posterPath = $storage->storePublic($posterFile, 'movies/posters');

    $proofFile = UploadedFile::fake()->image('proof.png', 600, 800);
    $proofMeta = $storage->storePaymentProof($proofFile);

    Storage::disk('public')->assertExists($posterPath);
    Storage::disk('local')->assertExists($proofMeta['path']);
    Storage::disk('public')->assertMissing($proofMeta['path']);

    $storage->deletePublic($posterPath);
    $storage->deletePrivate($proofMeta['path']);

    Storage::disk('public')->assertMissing($posterPath);
    Storage::disk('local')->assertMissing($proofMeta['path']);
});

it('restricts admin middleware to admin users and shares expected Inertia foundation props', function (): void {
    Route::middleware(['web', 'auth', 'admin'])->get('/_test/admin-ping', fn () => response('ok'));

    $customer = User::factory()->customer()->create();
    $admin = User::factory()->admin()->create();
    $cinema = Cinema::factory()->create(['name' => 'Prospect Mall', 'city' => 'Jakarta Selatan']);

    $this->actingAs($customer)->get('/_test/admin-ping')->assertForbidden();
    $this->actingAs($admin)->get('/_test/admin-ping')->assertOk();

    $this->withoutVite();

    $this->actingAs($customer)
        ->withSession(['success' => 'Kursi berhasil dipilih'])
        ->get(route('home'))
        ->assertOk()
        ->assertInertia(fn (Assert $page) => $page
            ->where('currency.code', 'IDR')
            ->where('currency.symbol', 'Rp')
            ->where('currency.minorUnit', 1)
            ->where('auth.user.id', $customer->id)
            ->where('auth.user.role', 'customer')
            ->where('activeCinema.id', $cinema->id)
            ->where('activeCinema.name', 'Prospect Mall')
            ->where('flash.success', 'Kursi berhasil dipilih')
        );
});
