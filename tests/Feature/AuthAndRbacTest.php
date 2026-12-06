<?php

use App\Enums\UserRole;
use App\Models\Cinema;
use App\Models\User;
use Illuminate\Http\UploadedFile;
use Illuminate\Support\Facades\Hash;
use Illuminate\Support\Facades\Route;
use Illuminate\Support\Facades\Storage;
use Inertia\Testing\AssertableInertia as Assert;

it('renders login and register inertia pages for guests', function (): void {
    $this->withoutVite();

    $this->get(route('login'))
        ->assertOk()
        ->assertInertia(fn (Assert $page): Assert => $page
            ->component('auth/Login')
        );

    $this->get(route('register'))
        ->assertOk()
        ->assertInertia(fn (Assert $page): Assert => $page
            ->component('auth/Register')
        );
});

it('registers a new customer with canonical customer role even if role is tampered', function (): void {
    $response = $this->post(route('register.store'), [
        'name' => 'Nadia Pratama',
        'email' => 'NADIA@example.com',
        'phone' => '081234567890',
        'password' => 'secret-pass-123',
        'password_confirmation' => 'secret-pass-123',
        'role' => 'admin',
    ]);

    $response->assertRedirect(route('home'));

    $user = User::query()->where('email', 'nadia@example.com')->first();

    expect($user)->not->toBeNull()
        ->and($user?->name)->toBe('Nadia Pratama')
        ->and($user?->phone)->toBe('081234567890')
        ->and($user?->role)->toBe(UserRole::Customer)
        ->and($user?->role->value)->toBe('customer')
        ->and($user?->isCustomer())->toBeTrue()
        ->and($user?->isAdmin())->toBeFalse()
        ->and(Hash::check('secret-pass-123', (string) $user?->password))->toBeTrue();

    $this->assertAuthenticatedAs($user);
});

it('validates registration fields properly', function (): void {
    User::factory()->create(['email' => 'existing@example.com']);

    $this->post(route('register.store'), [])
        ->assertSessionHasErrors(['name', 'email', 'password']);

    $this->post(route('register.store'), [
        'name' => 'Test User',
        'email' => 'existing@example.com',
        'password' => 'short',
        'password_confirmation' => 'mismatch',
    ])->assertSessionHasErrors(['email', 'password']);

    $this->assertGuest();
});

it('authenticates customer and preserves intended checkout redirect while blocking open redirects', function (): void {
    $customer = User::factory()->customer()->create([
        'email' => 'buyer@example.com',
        'password' => 'password123',
    ]);

    // Unsafe external protocol-relative intended URL must be ignored
    $this->get(route('login', ['intended' => '//evil.example.com']))->assertOk();
    expect(session('url.intended'))->toBeNull();

    // Safe relative intended URL (e.g. from clicking Total Checkout as guest) is preserved
    $this->get(route('login', ['intended' => '/?movie=1&showtime=5']))->assertOk();

    $this->post(route('login.store'), [
        'email' => 'buyer@example.com',
        'password' => 'password123',
        'remember' => true,
    ])->assertRedirect('/?movie=1&showtime=5');

    $this->assertAuthenticatedAs($customer);
});

it('redirects authenticated admin appropriately on login and protects against brute force attempts', function (): void {
    $admin = User::factory()->admin()->create([
        'email' => 'boss@example.com',
        'password' => 'admin-secret-123',
    ]);

    for ($attempt = 0; $attempt < 5; $attempt++) {
        $this->post(route('login.store'), [
            'email' => 'boss@example.com',
            'password' => 'wrong-password',
        ])->assertSessionHasErrors('email');
    }

    // 6th attempt is rate-limited
    $this->post(route('login.store'), [
        'email' => 'boss@example.com',
        'password' => 'admin-secret-123',
    ])->assertSessionHasErrors('email');

    $this->assertGuest();

    // Another email succeeds and redirects to admin dashboard when available (or home fallback)
    $otherAdmin = User::factory()->admin()->create([
        'email' => 'super@example.com',
        'password' => 'admin-secret-123',
    ]);

    $expectedDefault = Route::has('admin.dashboard') ? route('admin.dashboard') : route('home');

    $this->post(route('login.store'), [
        'email' => 'super@example.com',
        'password' => 'admin-secret-123',
    ])->assertRedirect($expectedDefault);

    $this->assertAuthenticatedAs($otherAdmin);

    // Authenticated user visiting guest routes is redirected away
    $this->get(route('login'))->assertRedirect(route('home'));
    $this->get(route('register'))->assertRedirect(route('home'));

    // Logout clears auth session
    $this->post(route('logout'))->assertRedirect(route('home'));
    $this->assertGuest();
});

it('enforces RBAC on admin routes for guests, customers, and admins', function (): void {
    $this->withoutVite();

    $customer = User::factory()->customer()->create();
    $admin = User::factory()->admin()->create();
    $cinema = Cinema::factory()->create();

    // Guest is redirected to login
    $this->get(route('admin.venues.index'))->assertRedirect(route('login'));
    $this->get(route('admin.showtimes.index'))->assertRedirect(route('login'));
    $this->post(route('admin.cinemas.store'), [])->assertRedirect(route('login'));

    // Customer gets 403 Forbidden
    $this->actingAs($customer)->get(route('admin.venues.index'))->assertForbidden();
    $this->actingAs($customer)->get(route('admin.showtimes.index'))->assertForbidden();
    $this->actingAs($customer)->post(route('admin.cinemas.store'), [
        'name' => 'Unauthorized Mall',
        'city' => 'Jakarta',
        'timezone' => 'Asia/Jakarta',
    ])->assertForbidden();
    $this->actingAs($customer)->post(route('admin.studios.store'), [
        'cinema_id' => $cinema->id,
        'name' => 'Studio X',
        'r1_seats_per_side' => 8,
    ])->assertForbidden();

    // Admin has access
    $this->actingAs($admin)->get(route('admin.venues.index'))->assertOk();
    $this->actingAs($admin)->get(route('admin.showtimes.index'))->assertOk();
});

it('protects settings endpoints from guests and renders role and active cinemas for authenticated users', function (): void {
    $this->withoutVite();

    $this->get(route('settings.edit'))->assertRedirect(route('login'));
    $this->patch(route('settings.update'), [])->assertRedirect(route('login'));
    $this->patch(route('settings.password.update'), [])->assertRedirect(route('login'));

    $activeCinema = Cinema::factory()->create(['name' => 'Prospect Mall', 'is_active' => true]);
    Cinema::factory()->create(['name' => 'Closed Cinema', 'is_active' => false]);

    $customer = User::factory()->customer()->create([
        'default_cinema_id' => $activeCinema->id,
    ]);
    $admin = User::factory()->admin()->create();

    $this->actingAs($customer)
        ->get(route('settings.edit'))
        ->assertOk()
        ->assertInertia(fn (Assert $page): Assert => $page
            ->component('customer/Settings')
            ->where('profile.role', 'customer')
            ->where('profile.default_cinema_id', $activeCinema->id)
            ->has('cinemas', 1)
            ->where('cinemas.0.name', 'Prospect Mall')
        );

    $this->actingAs($admin)
        ->get(route('settings.edit'))
        ->assertOk()
        ->assertInertia(fn (Assert $page): Assert => $page
            ->component('customer/Settings')
            ->where('profile.role', 'admin')
        );
});

it('updates user profile, default cinema, and replaces avatar on public disk', function (): void {
    Storage::fake('public');

    $cinema = Cinema::factory()->create(['is_active' => true]);
    $inactiveCinema = Cinema::factory()->create(['is_active' => false]);
    $otherUser = User::factory()->create(['email' => 'taken@example.com']);

    $user = User::factory()->customer()->create([
        'name' => 'Old Name',
        'email' => 'old@example.com',
        'email_verified_at' => now(),
    ]);

    // Reject duplicate email and inactive cinema
    $this->actingAs($user)
        ->patch(route('settings.update'), [
            'name' => 'New Name',
            'email' => $otherUser->email,
            'default_cinema_id' => $inactiveCinema->id,
        ])
        ->assertSessionHasErrors(['email', 'default_cinema_id']);

    // Upload invalid file type and oversized avatar (> 1 MB)
    $this->actingAs($user)
        ->patch(route('settings.update'), [
            'name' => 'New Name',
            'email' => 'old@example.com',
            'avatar' => UploadedFile::fake()->create('document.pdf', 100, 'application/pdf'),
        ])
        ->assertSessionHasErrors('avatar');

    $this->actingAs($user)
        ->patch(route('settings.update'), [
            'name' => 'New Name',
            'email' => 'old@example.com',
            'avatar' => UploadedFile::fake()->image('huge.png', 100, 100)->size(1200),
        ])
        ->assertSessionHasErrors('avatar');

    // Valid profile update + first avatar upload
    $firstAvatar = UploadedFile::fake()->image('avatar-1.png', 120, 120)->size(250);

    $this->actingAs($user)
        ->patch(route('settings.update'), [
            'name' => 'Updated Customer',
            'email' => 'new@example.com',
            'phone' => '089911223344',
            'default_cinema_id' => $cinema->id,
            'avatar' => $firstAvatar,
        ])
        ->assertRedirect()
        ->assertSessionHas('success');

    $user->refresh();
    $firstPath = $user->avatar_path;

    expect($user->name)->toBe('Updated Customer')
        ->and($user->email)->toBe('new@example.com')
        ->and($user->email_verified_at)->toBeNull()
        ->and($user->phone)->toBe('089911223344')
        ->and($user->default_cinema_id)->toBe($cinema->id)
        ->and($firstPath)->not->toBeNull()
        ->and($firstPath)->toStartWith('users/avatars/')
        ->and(session('active_cinema_id'))->toBe($cinema->id);

    Storage::disk('public')->assertExists((string) $firstPath);

    // Replace avatar and verify old avatar is deleted
    $secondAvatar = UploadedFile::fake()->image('avatar-2.webp', 120, 120)->size(200);

    $this->actingAs($user)
        ->patch(route('settings.update'), [
            'name' => 'Updated Customer',
            'email' => 'new@example.com',
            'avatar' => $secondAvatar,
        ])
        ->assertRedirect();

    $user->refresh();
    $secondPath = $user->avatar_path;

    expect($secondPath)->not->toBe($firstPath);
    Storage::disk('public')->assertMissing((string) $firstPath);
    Storage::disk('public')->assertExists((string) $secondPath);

    // Remove avatar
    $this->actingAs($user)
        ->patch(route('settings.update'), [
            'name' => 'Updated Customer',
            'email' => 'new@example.com',
            'remove_avatar' => true,
        ])
        ->assertRedirect();

    expect($user->fresh()?->avatar_path)->toBeNull();
    Storage::disk('public')->assertMissing((string) $secondPath);
});

it('updates user password only when current password is valid', function (): void {
    $user = User::factory()->customer()->create([
        'password' => 'current-password',
    ]);

    $this->actingAs($user)
        ->patch(route('settings.password.update'), [
            'current_password' => 'wrong-password',
            'password' => 'new-secure-password',
            'password_confirmation' => 'new-secure-password',
        ])
        ->assertSessionHasErrors('current_password');

    expect(Hash::check('current-password', (string) $user->fresh()?->password))->toBeTrue();

    $this->actingAs($user)
        ->patch(route('settings.password.update'), [
            'current_password' => 'current-password',
            'password' => 'new-secure-password',
            'password_confirmation' => 'new-secure-password',
        ])
        ->assertRedirect()
        ->assertSessionHas('success');

    expect(Hash::check('new-secure-password', (string) $user->fresh()?->password))->toBeTrue();
});
