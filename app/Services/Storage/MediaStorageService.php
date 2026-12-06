<?php

namespace App\Services\Storage;

use Illuminate\Contracts\Filesystem\Filesystem;
use Illuminate\Http\UploadedFile;
use Illuminate\Support\Facades\Storage;
use Illuminate\Support\Str;
use RuntimeException;

class MediaStorageService
{
    public function publicDisk(): Filesystem
    {
        return Storage::disk('public');
    }

    public function privateDisk(): Filesystem
    {
        return Storage::disk('local');
    }

    public function storePublic(UploadedFile $file, string $directory): string
    {
        $directory = trim($directory, '/');
        $filename = $this->generateFilename($file);

        $path = $this->publicDisk()->putFileAs($directory, $file, $filename);

        if ($path === false) {
            throw new RuntimeException("Failed to store public media in [{$directory}].");
        }

        return $path;
    }

    /**
     * @return array{path: string, mime: string, size: int}
     */
    public function storePaymentProof(UploadedFile $file): array
    {
        $directory = 'payment-proofs/'.now()->format('Y-m');
        $filename = $this->generateFilename($file);

        $path = $this->privateDisk()->putFileAs($directory, $file, $filename);

        if ($path === false) {
            throw new RuntimeException('Failed to store payment proof on private disk.');
        }

        return [
            'path' => $path,
            'mime' => $file->getMimeType() ?? $file->getClientMimeType(),
            'size' => (int) ($file->getSize() ?: 0),
        ];
    }

    public function deletePublic(?string $path): void
    {
        if (! $this->isRelativeStoragePath($path)) {
            return;
        }

        if ($this->publicDisk()->exists($path)) {
            $this->publicDisk()->delete($path);
        }
    }

    public function deletePrivate(?string $path): void
    {
        if (! $this->isRelativeStoragePath($path)) {
            return;
        }

        if ($this->privateDisk()->exists($path)) {
            $this->privateDisk()->delete($path);
        }
    }

    public static function resolvePublicUrl(?string $path): ?string
    {
        if ($path === null || $path === '') {
            return null;
        }

        if (str_starts_with($path, 'http://') || str_starts_with($path, 'https://') || str_starts_with($path, '/')) {
            return $path;
        }

        return Storage::disk('public')->url($path);
    }

    private function generateFilename(UploadedFile $file): string
    {
        $extension = $file->guessExtension() ?: $file->getClientOriginalExtension() ?: 'bin';

        return Str::uuid()->toString().'.'.strtolower($extension);
    }

    /**
     * @phpstan-assert-if-true non-empty-string $path
     */
    private function isRelativeStoragePath(?string $path): bool
    {
        if ($path === null || $path === '') {
            return false;
        }

        return ! str_starts_with($path, 'http://')
            && ! str_starts_with($path, 'https://')
            && ! str_starts_with($path, '/');
    }
}
