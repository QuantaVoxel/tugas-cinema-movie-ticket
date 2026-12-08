<?php

namespace App\Http\Middleware;

use App\Models\User;
use Closure;
use Illuminate\Http\Request;
use Symfony\Component\HttpFoundation\Response;

class EnsureUserIsCustomer
{
    private const string FORBIDDEN_MESSAGE = 'Akun admin tidak diizinkan melakukan transaksi atau mengakses halaman personal pembeli.';

    /**
     * Handle an incoming request.
     *
     * @param  Closure(Request): Response  $next
     */
    public function handle(Request $request, Closure $next): Response
    {
        $user = $request->user();

        if (! $user instanceof User) {
            if ($request->expectsJson()) {
                return response()->json([
                    'message' => 'Silakan masuk terlebih dahulu.',
                ], 401);
            }

            abort(401, 'Silakan masuk terlebih dahulu.');
        }

        if (! $user->isCustomer()) {
            if ($request->expectsJson()) {
                return response()->json([
                    'message' => self::FORBIDDEN_MESSAGE,
                ], 403);
            }

            abort(403, self::FORBIDDEN_MESSAGE);
        }

        return $next($request);
    }
}
