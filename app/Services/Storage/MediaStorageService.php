<?php

namespace App\Services\Storage;

use finfo;
use Illuminate\Contracts\Filesystem\Filesystem;
use Illuminate\Http\UploadedFile;
use Illuminate\Support\Facades\Http;
use Illuminate\Support\Facades\Storage;
use Illuminate\Support\Str;
use RuntimeException;
use Throwable;

class MediaStorageService
{
    private const int MAX_REMOTE_IMAGE_BYTES = 2 * 1024 * 1024;

    /**
     * @var array<string, string>
     */
    private const array ALLOWED_IMAGE_MIME_EXTENSIONS = [
        'image/jpeg' => 'jpg',
        'image/png' => 'png',
        'image/webp' => 'webp',
    ];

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

    public function storePublicFromUrl(string $url, string $directory): ?string
    {
        $trimmedUrl = trim($url);

        if ($trimmedUrl === '' || filter_var($trimmedUrl, FILTER_VALIDATE_URL) === false) {
            return null;
        }

        $scheme = strtolower((string) parse_url($trimmedUrl, PHP_URL_SCHEME));

        if (! in_array($scheme, ['http', 'https'], true)) {
            return null;
        }

        try {
            $response = Http::connectTimeout(3)
                ->timeout(6)
                ->get($trimmedUrl);

            if (! $response->successful()) {
                return null;
            }

            $contentLength = $response->header('Content-Length');

            if (is_numeric($contentLength) && (int) $contentLength > self::MAX_REMOTE_IMAGE_BYTES) {
                return null;
            }

            $body = $response->body();
            $size = strlen($body);

            if ($size === 0 || $size > self::MAX_REMOTE_IMAGE_BYTES) {
                return null;
            }

            $finfo = new finfo(FILEINFO_MIME_TYPE);
            $detectedMime = $finfo->buffer($body);
            $mime = is_string($detectedMime) ? strtolower($detectedMime) : '';
            $extension = self::ALLOWED_IMAGE_MIME_EXTENSIONS[$mime] ?? null;

            if ($extension === null) {
                return null;
            }

            $normalizedDirectory = trim($directory, '/');
            $path = $normalizedDirectory.'/'.Str::uuid()->toString().'.'.$extension;

            if (! $this->publicDisk()->put($path, $body)) {
                return null;
            }

            return $path;
        } catch (Throwable) {
            return null;
        }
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
