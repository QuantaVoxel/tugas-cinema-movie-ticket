<?php

namespace App\Services\KinoCheck;

use RuntimeException;
use Throwable;

class KinoCheckException extends RuntimeException
{
    public function __construct(
        string $message,
        public readonly int $statusCode = 503,
        public readonly bool $rateLimited = false,
        public readonly bool $notFound = false,
        ?Throwable $previous = null,
    ) {
        parent::__construct($message, 0, $previous);
    }

    public static function rateLimited(): self
    {
        return new self(
            message: 'Kuota harian API KinoCheck tercapai (HTTP 429). Silakan lanjutkan dengan Input Manual Tanpa KinoCheck.',
            statusCode: 429,
            rateLimited: true,
        );
    }

    public static function notFound(?string $detail = null): self
    {
        $suffix = $detail !== null && $detail !== '' ? " ({$detail})" : '';

        return new self(
            message: "Film tidak ditemukan di KinoCheck{$suffix}. Periksa kembali ID atau gunakan Input Manual Tanpa KinoCheck.",
            statusCode: 404,
            notFound: true,
        );
    }

    public static function timeout(?Throwable $previous = null): self
    {
        return new self(
            message: 'Koneksi ke KinoCheck API timeout atau terputus. Silakan gunakan Input Manual Tanpa KinoCheck.',
            statusCode: 504,
            previous: $previous,
        );
    }

    public static function upstreamFailure(int $status = 502, ?string $detail = null): self
    {
        $suffix = $detail !== null && $detail !== '' ? ": {$detail}" : '.';

        return new self(
            message: "KinoCheck API tidak dapat memproses permintaan (HTTP {$status}){$suffix} Silakan gunakan Input Manual Tanpa KinoCheck.",
            statusCode: 502,
        );
    }

    public function isRateLimited(): bool
    {
        return $this->rateLimited;
    }

    public function isNotFound(): bool
    {
        return $this->notFound;
    }

    public function httpStatusCode(): int
    {
        return $this->statusCode;
    }
}
