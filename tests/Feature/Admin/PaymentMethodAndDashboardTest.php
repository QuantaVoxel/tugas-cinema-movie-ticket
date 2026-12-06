<?php

use App\Enums\BookingStatus;
use App\Enums\MovieStatus;
use App\Enums\PaymentMethodType;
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
use Illuminate\Http\UploadedFile;
use Illuminate\Support\Facades\Storage;
use Inertia\Testing\AssertableInertia as Assert;

beforeEach(function (): void {
    $this->withoutVite();
});

it('restricts dashboard and payment method management routes to admin users only', function (): void {
    $customer = User::factory()->customer()->create();
    $method = PaymentMethod::factory()->create();

    $this->getJson(route('admin.dashboard'))->assertUnauthorized();
    $this->getJson(route('admin.payment-methods.index'))->assertUnauthorized();

    $this->actingAs($customer)->get(route('admin.dashboard'))->assertForbidden();
    $this->actingAs($customer)->get(route('admin.payment-methods.index'))->assertForbidden();
    $this->actingAs($customer)->post(route('admin.payment-methods.store'), [
        'name' => 'Bank Mandiri',
        'type' => PaymentMethodType::BankTransfer->value,
        'account_number' => '1234567890',
        'account_holder' => 'PT Cinema',
    ])->assertForbidden();
    $this->actingAs($customer)->put(route('admin.payment-methods.update', $method), [
        'name' => 'Updated Bank',
        'type' => PaymentMethodType::BankTransfer->value,
        'account_number' => '1234567890',
        'account_holder' => 'PT Cinema',
    ])->assertForbidden();
    $this->actingAs($customer)->patch(route('admin.payment-methods.toggle', $method))->assertForbidden();
    $this->actingAs($customer)->delete(route('admin.payment-methods.destroy', $method))->assertForbidden();
});

it('creates and updates bank transfer and e-wallet payment methods with validation', function (): void {
    $admin = User::factory()->admin()->create();

    $this->actingAs($admin)
        ->post(route('admin.payment-methods.store'), [
            'name' => 'Bank Mandiri',
            'type' => PaymentMethodType::BankTransfer->value,
            'account_number' => '',
            'account_holder' => '',
        ])
        ->assertSessionHasErrors(['account_number', 'account_holder']);

    $this->actingAs($admin)
        ->post(route('admin.payment-methods.store'), [
            'name' => 'Bank Mandiri',
            'type' => PaymentMethodType::BankTransfer->value,
            'account_number' => '1400099887766',
            'account_holder' => 'PT Cinema Ticket Nusantara',
            'instructions' => 'Transfer sesuai nominal tagihan.',
            'is_active' => true,
            'sort_order' => 1,
        ])
        ->assertRedirect(route('admin.payment-methods.index'))
        ->assertSessionHas('success');

    $bankMethod = PaymentMethod::query()->where('name', 'Bank Mandiri')->firstOrFail();
    expect($bankMethod->type)->toBe(PaymentMethodType::BankTransfer)
        ->and($bankMethod->account_number)->toBe('1400099887766')
        ->and($bankMethod->is_active)->toBeTrue()
        ->and($bankMethod->sort_order)->toBe(1);

    $this->actingAs($admin)
        ->post(route('admin.payment-methods.store'), [
            'name' => 'OVO Official',
            'type' => PaymentMethodType::EWallet->value,
            'account_number' => '081234567890',
            'account_holder' => 'Cinema Ticket OVO',
            'is_active' => false,
            'sort_order' => 2,
        ])
        ->assertRedirect(route('admin.payment-methods.index'));

    $ewalletMethod = PaymentMethod::query()->where('name', 'OVO Official')->firstOrFail();
    expect($ewalletMethod->type)->toBe(PaymentMethodType::EWallet)
        ->and($ewalletMethod->is_active)->toBeFalse();

    $this->actingAs($admin)
        ->put(route('admin.payment-methods.update', $ewalletMethod), [
            'name' => 'OVO Business',
            'type' => PaymentMethodType::EWallet->value,
            'account_number' => '081200001111',
            'account_holder' => 'Cinema Ticket Official',
            'instructions' => 'Kirim via aplikasi OVO.',
            'is_active' => true,
            'sort_order' => 5,
        ])
        ->assertRedirect(route('admin.payment-methods.index'))
        ->assertSessionHas('success');

    $ewalletMethod->refresh();
    expect($ewalletMethod->name)->toBe('OVO Business')
        ->and($ewalletMethod->account_number)->toBe('081200001111')
        ->and($ewalletMethod->is_active)->toBeTrue()
        ->and($ewalletMethod->sort_order)->toBe(5);
});

it('validates qris qr_code upload MIME and 2MB limit, stores to public disk, and replaces old QR file on update', function (): void {
    Storage::fake('public');
    $admin = User::factory()->admin()->create();

    $this->actingAs($admin)
        ->post(route('admin.payment-methods.store'), [
            'name' => 'QRIS Cinema',
            'type' => PaymentMethodType::Qris->value,
            'is_active' => true,
            'sort_order' => 3,
        ])
        ->assertSessionHasErrors(['qr_code']);

    $invalidMimeFile = UploadedFile::fake()->create('qris.pdf', 120, 'application/pdf');
    $this->actingAs($admin)
        ->post(route('admin.payment-methods.store'), [
            'name' => 'QRIS Cinema',
            'type' => PaymentMethodType::Qris->value,
            'qr_code' => $invalidMimeFile,
            'is_active' => true,
            'sort_order' => 3,
        ])
        ->assertSessionHasErrors(['qr_code']);

    $oversizedFile = UploadedFile::fake()->image('qris-big.png', 800, 800)->size(2049);
    $this->actingAs($admin)
        ->post(route('admin.payment-methods.store'), [
            'name' => 'QRIS Cinema',
            'type' => PaymentMethodType::Qris->value,
            'qr_code' => $oversizedFile,
            'is_active' => true,
            'sort_order' => 3,
        ])
        ->assertSessionHasErrors(['qr_code']);

    $validQr = UploadedFile::fake()->image('qris.png', 400, 400)->size(512);
    $this->actingAs($admin)
        ->post(route('admin.payment-methods.store'), [
            'name' => 'QRIS Cinema',
            'type' => PaymentMethodType::Qris->value,
            'account_holder' => 'Cinema Ticket QRIS',
            'qr_code' => $validQr,
            'instructions' => 'Scan QRIS untuk membayar.',
            'is_active' => true,
            'sort_order' => 3,
        ])
        ->assertRedirect(route('admin.payment-methods.index'))
        ->assertSessionHas('success');

    $qrisMethod = PaymentMethod::query()->where('name', 'QRIS Cinema')->firstOrFail();
    $firstQrPath = $qrisMethod->qr_code_path;

    expect($firstQrPath)->not->toBeNull()
        ->and($firstQrPath)->toStartWith('payment-methods/qr/')
        ->and($qrisMethod->account_number)->toBeNull();
    Storage::disk('public')->assertExists((string) $firstQrPath);

    $this->actingAs($admin)
        ->put(route('admin.payment-methods.update', $qrisMethod), [
            'name' => 'QRIS Cinema Utama',
            'type' => PaymentMethodType::Qris->value,
            'account_holder' => 'Cinema Ticket Merchant',
            'instructions' => 'Scan QR terbaru.',
            'is_active' => true,
            'sort_order' => 1,
        ])
        ->assertRedirect(route('admin.payment-methods.index'));

    $qrisMethod->refresh();
    expect($qrisMethod->qr_code_path)->toBe($firstQrPath);
    Storage::disk('public')->assertExists((string) $firstQrPath);

    $replacementQr = UploadedFile::fake()->image('qris-new.webp', 500, 500)->size(400);
    $this->actingAs($admin)
        ->put(route('admin.payment-methods.update', $qrisMethod), [
            'name' => 'QRIS Cinema Utama',
            'type' => PaymentMethodType::Qris->value,
            'account_holder' => 'Cinema Ticket Merchant',
            'qr_code' => $replacementQr,
            'is_active' => true,
            'sort_order' => 1,
        ])
        ->assertRedirect(route('admin.payment-methods.index'));

    $qrisMethod->refresh();
    $secondQrPath = $qrisMethod->qr_code_path;

    expect($secondQrPath)->not->toBe($firstQrPath)
        ->and($secondQrPath)->toStartWith('payment-methods/qr/');
    Storage::disk('public')->assertMissing((string) $firstQrPath);
    Storage::disk('public')->assertExists((string) $secondQrPath);
});

it('toggles active status, renders index props, and protects payment methods referenced by payments from deletion', function (): void {
    Storage::fake('public');
    $admin = User::factory()->admin()->create();

    $unusedQr = UploadedFile::fake()->image('unused.png', 300, 300);
    $unusedPath = Storage::disk('public')->putFileAs('payment-methods/qr', $unusedQr, 'unused-test.png');

    $unusedMethod = PaymentMethod::factory()->qris()->create([
        'name' => 'QRIS Sementara',
        'qr_code_path' => $unusedPath,
        'is_active' => true,
        'sort_order' => 2,
    ]);

    $usedMethod = PaymentMethod::factory()->create([
        'name' => 'Bank BCA Utama',
        'is_active' => true,
        'sort_order' => 1,
    ]);

    Payment::factory()->create([
        'payment_method_id' => $usedMethod->id,
    ]);

    $this->actingAs($admin)
        ->get(route('admin.payment-methods.index'))
        ->assertOk()
        ->assertInertia(fn (Assert $page) => $page
            ->component('admin/payment-methods/Index')
            ->has('paymentMethods', 2)
            ->where('paymentMethods.0.id', $usedMethod->id)
            ->where('paymentMethods.0.payments_count', 1)
            ->where('paymentMethods.0.can_delete', false)
            ->where('paymentMethods.1.id', $unusedMethod->id)
            ->where('paymentMethods.1.can_delete', true)
        );

    $this->actingAs($admin)
        ->patch(route('admin.payment-methods.toggle', $usedMethod))
        ->assertRedirect(route('admin.payment-methods.index'))
        ->assertSessionHas('success');

    expect($usedMethod->fresh()?->is_active)->toBeFalse();

    $this->actingAs($admin)
        ->delete(route('admin.payment-methods.destroy', $usedMethod))
        ->assertRedirect(route('admin.payment-methods.index'))
        ->assertSessionHas('error');

    $this->assertModelExists($usedMethod);

    $this->actingAs($admin)
        ->delete(route('admin.payment-methods.destroy', $unusedMethod))
        ->assertRedirect(route('admin.payment-methods.index'))
        ->assertSessionHas('success');

    $this->assertModelMissing($unusedMethod);
    Storage::disk('public')->assertMissing((string) $unusedPath);
});

it('renders admin dashboard summary metrics, active now_playing movies, and fifo waiting verification preview', function (): void {
    $admin = User::factory()->admin()->create();
    $customer = User::factory()->customer()->create(['name' => 'Raka Pratama']);
    $cinema = Cinema::factory()->create(['name' => 'Prospect Mall']);
    $studio = Studio::factory()->create(['cinema_id' => $cinema->id]);
    $seats = Seat::factory()->count(4)->create(['studio_id' => $studio->id]);

    $nowPlayingMovie = Movie::factory()->nowPlaying()->create([
        'title' => 'Ford v Ferrari',
        'duration_minutes' => 152,
    ]);
    Movie::factory()->comingSoon()->create(['title' => 'Dune Part Three']);
    Movie::factory()->create(['title' => 'Draft Movie', 'status' => MovieStatus::Draft]);

    $activeShowtime = Showtime::factory()->create([
        'movie_id' => $nowPlayingMovie->id,
        'studio_id' => $studio->id,
        'status' => ShowtimeStatus::Active,
    ]);
    Showtime::factory()->create([
        'movie_id' => $nowPlayingMovie->id,
        'studio_id' => $studio->id,
        'status' => ShowtimeStatus::Cancelled,
    ]);

    $todayConfirmed = Booking::factory()->confirmed()->create([
        'user_id' => $customer->id,
        'showtime_id' => $activeShowtime->id,
        'seat_count' => 2,
        'total_amount' => 120000,
        'verified_at' => now(),
    ]);
    BookingSeat::factory()->buyout()->create([
        'booking_id' => $todayConfirmed->id,
        'showtime_id' => $activeShowtime->id,
        'seat_id' => $seats[0]->id,
        'seat_code' => 'R1-S1',
    ]);
    BookingSeat::factory()->buyout()->create([
        'booking_id' => $todayConfirmed->id,
        'showtime_id' => $activeShowtime->id,
        'seat_id' => $seats[1]->id,
        'seat_code' => 'R1-S2',
    ]);

    $yesterdayConfirmed = Booking::factory()->confirmed()->create([
        'user_id' => $customer->id,
        'showtime_id' => $activeShowtime->id,
        'seat_count' => 1,
        'total_amount' => 50000,
        'verified_at' => now()->subDay(),
    ]);
    BookingSeat::factory()->buyout()->create([
        'booking_id' => $yesterdayConfirmed->id,
        'showtime_id' => $activeShowtime->id,
        'seat_id' => $seats[2]->id,
        'seat_code' => 'R1-S3',
    ]);

    $olderWaiting = Booking::factory()->waitingVerification()->create([
        'booking_code' => 'CT-20261207-OLD1',
        'user_id' => $customer->id,
        'showtime_id' => $activeShowtime->id,
        'seat_count' => 1,
        'total_amount' => 50000,
        'submitted_at' => now()->subMinutes(10),
    ]);
    BookingSeat::factory()->create([
        'booking_id' => $olderWaiting->id,
        'showtime_id' => $activeShowtime->id,
        'seat_id' => $seats[3]->id,
        'seat_code' => 'R1-S4',
    ]);

    Booking::factory()->waitingVerification()->create([
        'booking_code' => 'CT-20261207-NEW2',
        'user_id' => $customer->id,
        'showtime_id' => $activeShowtime->id,
        'seat_count' => 1,
        'total_amount' => 75000,
        'submitted_at' => now()->subMinutes(2),
    ]);

    Booking::factory()->create([
        'user_id' => $customer->id,
        'showtime_id' => $activeShowtime->id,
        'status' => BookingStatus::PendingPayment,
        'total_amount' => 99000,
    ]);

    PaymentMethod::factory()->count(2)->create(['is_active' => true]);
    PaymentMethod::factory()->create(['is_active' => false]);

    $this->actingAs($admin)
        ->get(route('admin.dashboard'))
        ->assertOk()
        ->assertInertia(fn (Assert $page) => $page
            ->component('admin/Dashboard')
            ->where('metrics.waiting_verification_count', 2)
            ->where('metrics.today_buyout_seats_count', 2)
            ->where('metrics.confirmed_revenue', 170000)
            ->where('metrics.today_confirmed_revenue', 120000)
            ->where('metrics.confirmed_bookings_count', 2)
            ->where('metrics.active_movies_count', 1)
            ->where('metrics.active_payment_methods_count', 2)
            ->where('metrics.total_payment_methods_count', 3)
            ->has('activeMovies', 1)
            ->where('activeMovies.0.title', 'Ford v Ferrari')
            ->where('activeMovies.0.active_showtimes_count', 1)
            ->has('recentWaitingBookings', 2)
            ->where('recentWaitingBookings.0.booking_code', 'CT-20261207-OLD1')
            ->where('recentWaitingBookings.1.booking_code', 'CT-20261207-NEW2')
        );
});
