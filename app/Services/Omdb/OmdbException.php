<?php

namespace App\Services\Omdb;

use RuntimeException;
use Throwable;

class OmdbException extends RuntimeException
{
    public function __construct(
        string $message,
        public readonly int $statusCode = 503,
        public readonly bool $rateLimited = false,
        public readonly bool $notFound = false,
        public readonly bool $tooManyResults = false,
        public readonly bool $invalidApiKey = false,
        public readonly bool $missingApiKey = false,
        ?Throwable $previous = null,
    ) {
        parent::__construct($message, 0, $previous);
    }

    public static function missingApiKey(): self
    {
        return new self(
            message: 'OMDb API key belum dikonfigurasi. Lengkapi OMDB_API_KEY atau gunakan Input Manual.',
            statusCode: 503,
            missingApiKey: true,
        );
    }

    public static function invalidApiKey(): self
    {
        return new self(
            message: 'OMDb API key tidak valid atau ditolak oleh layanan OMDb. Periksa konfigurasi atau gunakan Input Manual.',
            statusCode: 502,
            invalidApiKey: true,
        );
    }

    public static function rateLimited(): self
    {
        return new self(
            message: 'Kuota permintaan OMDb API tercapai (HTTP 429 / Request limit reached). Silakan tunggu atau gunakan Input Manual.',
            statusCode: 429,
            rateLimited: true,
        );
    }

    public static function tooManyResults(): self
    {
        return new self(
            message: 'Hasil pencarian OMDb terlalu banyak. Gunakan kata kunci judul yang lebih spesifik.',
            statusCode: 422,
            tooManyResults: true,
        );
    }

    public static function notFound(?string $detail = null): self
    {
        $suffix = $detail !== null && $detail !== '' ? " ({$detail})" : '';

        return new self(
            message: "Film tidak ditemukan di OMDb{$suffix}. Periksa kembali judul/IMDb ID atau gunakan Input Manual.",
            statusCode: 404,
            notFound: true,
        );
    }

    public static function timeout(?Throwable $previous = null): self
    {
        return new self(
            message: 'Koneksi ke OMDb API timeout atau terputus. Silakan coba lagi atau gunakan Input Manual.',
            statusCode: 504,
            previous: $previous,
        );
    }

    public static function upstreamFailure(int $status = 502, ?string $detail = null): self
    {
        $suffix = $detail !== null && $detail !== '' ? ": {$detail}" : '.';

        return new self(
            message: "OMDb API tidak dapat memproses permintaan (HTTP {$status}){$suffix} Silakan gunakan Input Manual.",
            statusCode: 502,
        );
    }

    public function httpStatusCode(): int
    {
        return $this->statusCode;
    }

    public function isRateLimited(): bool
    {
        return $this->rateLimited;
    }

    public function isNotFound(): bool
    {
        return $this->notFound;
    }

    public function isTooManyResults(): bool
    {
        return $this->tooManyResults;
    }

    public function isInvalidApiKey(): bool
    {
        return $this->invalidApiKey;
    }

    public function isMissingApiKey(): bool
    {
        return $this->missingApiKey;
    }
}
