<?php

namespace App\Http\Controllers\Admin;

use App\Enums\BookingStatus;
use App\Enums\SeatLockStatus;
use App\Enums\ShowtimeStatus;
use App\Http\Controllers\Controller;
use App\Models\Booking;
use App\Models\BookingSeat;
use App\Models\Movie;
use App\Models\PaymentMethod;
use Illuminate\Database\Eloquent\Builder;
use Inertia\Inertia;
use Inertia\Response;

class DashboardController extends Controller
{
    public function __invoke(): Response
    {
        $startOfDay = now()->startOfDay();
        $endOfDay = now()->endOfDay();

        $waitingVerificationCount = Booking::query()
            ->where('status', BookingStatus::WaitingVerification)
            ->count();

        $todayBuyoutSeatsCount = BookingSeat::query()
            ->where('lock_status', SeatLockStatus::Buyout)
            ->where('is_active', 1)
            ->whereHas('booking', function (Builder $query) use ($startOfDay, $endOfDay): void {
                $query->where('status', BookingStatus::Confirmed)
                    ->where(function (Builder $dateQuery) use ($startOfDay, $endOfDay): void {
                        $dateQuery->whereBetween('verified_at', [$startOfDay, $endOfDay])
                            ->orWhere(function (Builder $fallbackQuery) use ($startOfDay, $endOfDay): void {
                                $fallbackQuery->whereNull('verified_at')
                                    ->whereBetween('created_at', [$startOfDay, $endOfDay]);
                            });
                    });
            })
            ->count();

        $confirmedRevenue = (int) Booking::query()
            ->where('status', BookingStatus::Confirmed)
            ->sum('total_amount');

        $todayConfirmedRevenue = (int) Booking::query()
            ->where('status', BookingStatus::Confirmed)
            ->where(function (Builder $dateQuery) use ($startOfDay, $endOfDay): void {
                $dateQuery->whereBetween('verified_at', [$startOfDay, $endOfDay])
                    ->orWhere(function (Builder $fallbackQuery) use ($startOfDay, $endOfDay): void {
                        $fallbackQuery->whereNull('verified_at')
                            ->whereBetween('created_at', [$startOfDay, $endOfDay]);
                    });
            })
            ->sum('total_amount');

        $confirmedBookingsCount = Booking::query()
            ->where('status', BookingStatus::Confirmed)
            ->count();

        $activeMovies = Movie::query()
            ->nowPlaying()
            ->withCount([
                'showtimes as active_showtimes_count' => fn (Builder $query) => $query->where('status', ShowtimeStatus::Active),
            ])
            ->orderBy('title')
            ->get()
            ->map(fn (Movie $movie): array => [
                'id' => $movie->id,
                'title' => $movie->title,
                'slug' => $movie->slug,
                'release_year' => $movie->release_year,
                'duration_minutes' => $movie->duration_minutes,
                'genres' => $movie->genres ?? [],
                'poster_url' => $movie->poster_url,
                'active_showtimes_count' => (int) ($movie->getAttribute('active_showtimes_count') ?? 0),
            ])
            ->values();

        $recentWaitingBookings = Booking::query()
            ->where('status', BookingStatus::WaitingVerification)
            ->with([
                'user:id,name',
                'showtime:id,movie_id,studio_id,starts_at',
                'showtime.movie:id,title',
                'showtime.studio:id,cinema_id,name',
                'showtime.studio.cinema:id,name',
            ])
            ->orderBy('submitted_at')
            ->orderBy('id')
            ->limit(5)
            ->get()
            ->map(fn (Booking $booking): array => [
                'id' => $booking->id,
                'booking_code' => $booking->booking_code,
                'seat_count' => $booking->seat_count,
                'total_amount' => $booking->total_amount,
                'currency' => $booking->currency,
                'submitted_at' => $booking->submitted_at?->toIso8601String(),
                'customer_name' => $booking->user->name,
                'movie_title' => $booking->showtime->movie->title,
                'cinema_name' => $booking->showtime->studio->cinema->name,
            ])
            ->values();

        $activePaymentMethodsCount = PaymentMethod::query()->active()->count();
        $totalPaymentMethodsCount = PaymentMethod::query()->count();

        return Inertia::render('admin/Dashboard', [
            'metrics' => [
                'waiting_verification_count' => $waitingVerificationCount,
                'today_buyout_seats_count' => $todayBuyoutSeatsCount,
                'confirmed_revenue' => $confirmedRevenue,
                'today_confirmed_revenue' => $todayConfirmedRevenue,
                'confirmed_bookings_count' => $confirmedBookingsCount,
                'active_movies_count' => $activeMovies->count(),
                'active_payment_methods_count' => $activePaymentMethodsCount,
                'total_payment_methods_count' => $totalPaymentMethodsCount,
            ],
            'activeMovies' => $activeMovies,
            'recentWaitingBookings' => $recentWaitingBookings,
        ]);
    }
}
