<?php

namespace App\Http\Controllers\Auth;

use App\Http\Controllers\Controller;
use App\Http\Requests\Auth\LoginRequest;
use App\Models\User;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Route;
use Inertia\Inertia;
use Inertia\Response;

class LoginController extends Controller
{
    public function create(Request $request): Response
    {
        $intended = $request->query('intended');

        if (
            is_string($intended)
            && str_starts_with($intended, '/')
            && ! str_starts_with($intended, '//')
        ) {
            $request->session()->put('url.intended', $intended);
        }

        return Inertia::render('auth/Login');
    }

    public function store(LoginRequest $request): RedirectResponse
    {
        $request->authenticate();

        $request->session()->regenerate();

        $user = $request->user();
        $defaultRedirect = $user instanceof User && $user->isAdmin()
            ? (Route::has('admin.dashboard') ? route('admin.dashboard') : route('home'))
            : route('home');

        return redirect()->intended($defaultRedirect);
    }
}
