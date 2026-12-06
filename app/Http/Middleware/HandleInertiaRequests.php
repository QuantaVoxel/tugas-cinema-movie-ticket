<?php

namespace App\Http\Middleware;

use App\Models\Cinema;
use App\Models\User;
use Illuminate\Http\Request;
use Inertia\Middleware;

class HandleInertiaRequests extends Middleware
{
    /**
     * The root template that's loaded on the first page visit.
     *
     * @see https://inertiajs.com/server-side-setup#root-template
     *
     * @var string
     */
    protected $rootView = 'app';

    /**
     * Determines the current asset version.
     *
     * @see https://inertiajs.com/asset-versioning
     */
    public function version(Request $request): ?string
    {
        return parent::version($request);
    }

    /**
     * Define the props that are shared by default.
     *
     * @see https://inertiajs.com/shared-data
     *
     * @return array<string, mixed>
     */
    public function share(Request $request): array
    {
        $user = $request->user();

        return [
            ...parent::share($request),
            'name' => config('app.name'),
            'currency' => [
                'code' => (string) config('cinema.currency.code', 'IDR'),
                'symbol' => (string) config('cinema.currency.symbol', 'Rp'),
                'minorUnit' => (int) config('cinema.currency.minor_unit', 1),
            ],
            'auth' => [
                'user' => fn (): ?array => $user instanceof User ? [
                    'id' => $user->id,
                    'name' => $user->name,
                    'email' => $user->email,
                    'role' => $user->role->value,
                    'avatar_url' => $user->avatar_url,
                    'default_cinema_id' => $user->default_cinema_id,
                ] : null,
            ],
            'activeCinema' => fn (): ?array => $this->resolveActiveCinema($request, $user),
            'flash' => [
                'success' => fn (): ?string => $this->getFlashMessage($request, 'success'),
                'error' => fn (): ?string => $this->getFlashMessage($request, 'error'),
            ],
        ];
    }

    /**
     * @return array{id: int, name: string, city: string}|null
     */
    private function resolveActiveCinema(Request $request, ?User $user): ?array
    {
        $requestedCinemaId = $request->filled('cinema') && is_numeric($request->query('cinema'))
            ? $request->integer('cinema')
            : null;

        $sessionCinemaId = $request->hasSession() ? $request->session()->get('active_cinema_id') : null;
        $candidateId = $requestedCinemaId ?? (is_numeric($sessionCinemaId) ? (int) $sessionCinemaId : null) ?? $user?->default_cinema_id;

        $cinema = $candidateId !== null
            ? Cinema::query()->active()->select(['id', 'name', 'city'])->find($candidateId)
            : null;

        $cinema ??= Cinema::query()->active()->select(['id', 'name', 'city'])->orderBy('id')->first();

        if (! $cinema instanceof Cinema) {
            return null;
        }

        return [
            'id' => $cinema->id,
            'name' => $cinema->name,
            'city' => $cinema->city,
        ];
    }

    private function getFlashMessage(Request $request, string $key): ?string
    {
        if (! $request->hasSession()) {
            return null;
        }

        $value = $request->session()->get($key);

        return is_string($value) ? $value : null;
    }
}
