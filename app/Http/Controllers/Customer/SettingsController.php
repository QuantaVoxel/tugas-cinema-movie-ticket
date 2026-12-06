<?php

namespace App\Http\Controllers\Customer;

use App\Http\Controllers\Controller;
use App\Http\Requests\Customer\UpdatePasswordRequest;
use App\Http\Requests\Customer\UpdateSettingsRequest;
use App\Models\Cinema;
use App\Models\User;
use App\Services\Storage\MediaStorageService;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Inertia\Inertia;
use Inertia\Response;
use Throwable;

class SettingsController extends Controller
{
    public function edit(Request $request): Response
    {
        $user = $request->user();
        abort_unless($user instanceof User, 401);

        $cinemas = Cinema::query()
            ->active()
            ->select(['id', 'name', 'city'])
            ->orderBy('name')
            ->get()
            ->map(static fn (Cinema $cinema): array => [
                'id' => $cinema->id,
                'name' => $cinema->name,
                'city' => $cinema->city,
            ])
            ->values()
            ->all();

        return Inertia::render('customer/Settings', [
            'profile' => [
                'id' => $user->id,
                'name' => $user->name,
                'email' => $user->email,
                'phone' => $user->phone,
                'role' => $user->role->value,
                'avatar_url' => $user->avatar_url,
                'default_cinema_id' => $user->default_cinema_id,
            ],
            'cinemas' => $cinemas,
        ]);
    }

    public function update(UpdateSettingsRequest $request, MediaStorageService $mediaStorage): RedirectResponse
    {
        $user = $request->user();
        abort_unless($user instanceof User, 401);

        $validated = $request->validated();
        $oldAvatarPath = $user->avatar_path;
        $newAvatarPath = null;
        $shouldRemoveAvatar = $request->boolean('remove_avatar');

        $avatarFile = $request->file('avatar');
        if ($avatarFile !== null) {
            $newAvatarPath = $mediaStorage->storePublic($avatarFile, 'users/avatars');
        }

        $user->fill([
            'name' => $validated['name'],
            'email' => $validated['email'],
            'phone' => $validated['phone'] ?? null,
            'default_cinema_id' => $validated['default_cinema_id'] ?? null,
        ]);

        if ($newAvatarPath !== null) {
            $user->avatar_path = $newAvatarPath;
        } elseif ($shouldRemoveAvatar) {
            $user->avatar_path = null;
        }

        if ($user->isDirty('email')) {
            $user->email_verified_at = null;
        }

        try {
            $user->save();
        } catch (Throwable $exception) {
            if ($newAvatarPath !== null) {
                $mediaStorage->deletePublic($newAvatarPath);
            }

            throw $exception;
        }

        if (($newAvatarPath !== null || $shouldRemoveAvatar) && $oldAvatarPath !== null && $oldAvatarPath !== $newAvatarPath) {
            $mediaStorage->deletePublic($oldAvatarPath);
        }

        if ($user->default_cinema_id !== null) {
            $request->session()->put('active_cinema_id', $user->default_cinema_id);
        } else {
            $request->session()->forget('active_cinema_id');
        }

        return back()->with('success', 'Profil dan pengaturan akun berhasil diperbarui.');
    }

    public function updatePassword(UpdatePasswordRequest $request): RedirectResponse
    {
        $user = $request->user();
        abort_unless($user instanceof User, 401);

        $user->update([
            'password' => $request->validated('password'),
        ]);

        return back()->with('success', 'Kata sandi berhasil diperbarui.');
    }
}
