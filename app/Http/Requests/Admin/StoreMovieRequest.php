<?php

namespace App\Http\Requests\Admin;

use App\Enums\MovieSource;
use App\Enums\MovieStatus;
use App\Models\Movie;
use Illuminate\Contracts\Validation\ValidationRule;
use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Validation\Rule;
use Illuminate\Validation\Validator;

class StoreMovieRequest extends FormRequest
{
    public function authorize(): bool
    {
        return $this->user()?->isAdmin() ?? false;
    }

    protected function prepareForValidation(): void
    {
        $genres = $this->input('genres');

        if (is_string($genres)) {
            $parsedGenres = array_values(array_filter(
                array_map(static fn (string $item): string => trim($item), explode(',', $genres)),
                static fn (string $item): bool => $item !== '',
            ));

            $this->merge(['genres' => $parsedGenres]);
        }

        $youtubeInput = $this->input('trailer_youtube_id');

        if (is_string($youtubeInput) && trim($youtubeInput) !== '') {
            $this->merge([
                'trailer_youtube_id' => $this->extractYoutubeId($youtubeInput),
            ]);
        }

        if (! $this->filled('source')) {
            $this->merge([
                'source' => MovieSource::Manual->value,
            ]);
        }

        $imdbInput = $this->input('imdb_id');

        if (is_string($imdbInput)) {
            $trimmedImdb = trim($imdbInput);

            $this->merge([
                'imdb_id' => $trimmedImdb !== '' ? strtolower($trimmedImdb) : null,
            ]);
        }
    }

    /**
     * @return array<string, ValidationRule|array<mixed>|string>
     */
    public function rules(): array
    {
        $movie = $this->movie();
        $isNowPlaying = $this->input('status') === MovieStatus::NowPlaying->value;
        $requiresPosterUpload = $isNowPlaying
            && ! $this->hasReusablePoster($movie)
            && ! $this->hasValidRemotePosterUrl()
            && ! $this->hasValidTrailerThumbnailUrl($movie);

        return [
            'source' => ['required', Rule::enum(MovieSource::class)],
            'kinocheck_id' => [
                'nullable',
                'string',
                'max:32',
                Rule::unique('movies', 'kinocheck_id')->ignore($movie?->id),
            ],
            'tmdb_id' => ['nullable', 'integer', 'min:1'],
            'imdb_id' => [
                'nullable',
                'string',
                'max:20',
                'regex:/^tt\d+$/i',
                Rule::unique('movies', 'imdb_id')->ignore($movie?->id),
            ],
            'remote_poster_url' => ['nullable', 'url:http,https', 'max:500'],
            'title' => ['required', 'string', 'max:255'],
            'release_year' => ['nullable', 'integer', 'min:1900', 'max:2100'],
            'release_date' => ['nullable', 'date'],
            'duration_minutes' => [
                Rule::requiredIf($isNowPlaying),
                'nullable',
                'integer',
                'min:1',
                'max:600',
            ],
            'synopsis' => [
                Rule::requiredIf($isNowPlaying),
                'nullable',
                'string',
                'max:5000',
            ],
            'poster' => [
                Rule::requiredIf($requiresPosterUpload),
                'nullable',
                'image',
                'mimes:jpeg,jpg,png,webp',
                'max:2048',
            ],
            'remove_poster' => ['nullable', 'boolean'],
            'trailer_youtube_id' => ['nullable', 'string', 'max:32'],
            'trailer_url' => ['nullable', 'url', 'max:255'],
            'trailer_thumbnail_url' => ['nullable', 'url', 'max:255'],
            'genres' => ['nullable', 'array', 'max:20'],
            'genres.*' => ['string', 'max:50'],
            'status' => ['required', Rule::enum(MovieStatus::class)],
            'casts' => ['nullable', 'array', 'max:30'],
            'casts.*.id' => ['nullable', 'integer'],
            'casts.*.actor_name' => ['required', 'string', 'max:120'],
            'casts.*.role_name' => ['nullable', 'string', 'max:120'],
            'casts.*.avatar' => ['nullable', 'image', 'mimes:jpeg,jpg,png,webp', 'max:1024'],
            'casts.*.remove_avatar' => ['nullable', 'boolean'],
            'casts.*.sort_order' => ['nullable', 'integer', 'min:0'],
        ];
    }

    /**
     * @return array<int, callable(Validator): void>
     */
    public function after(): array
    {
        return [
            function (Validator $validator): void {
                if ($this->input('status') !== MovieStatus::NowPlaying->value) {
                    return;
                }

                if (trim((string) $this->input('synopsis', '')) === '') {
                    $validator->errors()->add(
                        'synopsis',
                        'Sinopsis wajib diisi sebelum film dipublikasikan sebagai Now Playing.',
                    );
                }

                if ($this->integer('duration_minutes') <= 0) {
                    $validator->errors()->add(
                        'duration_minutes',
                        'Durasi film (> 0 menit) wajib diisi sebelum status Now Playing.',
                    );
                }

                if (
                    ! $this->hasFile('poster')
                    && ! $this->hasReusablePoster($this->movie())
                    && ! $this->hasValidRemotePosterUrl()
                    && ! $this->hasValidTrailerThumbnailUrl($this->movie())
                ) {
                    $validator->errors()->add(
                        'poster',
                        'Poster vertikal wajib diunggah atau URL poster/thumbnail trailer harus tersedia sebelum film dipublikasikan sebagai Now Playing.',
                    );
                }
            },
        ];
    }

    /**
     * @return array<string, string>
     */
    public function messages(): array
    {
        return [
            'title.required' => 'Judul film wajib diisi.',
            'kinocheck_id.unique' => 'Film dengan KinoCheck ID ini sudah terdaftar di katalog.',
            'imdb_id.regex' => 'Format IMDb ID harus diawali "tt" diikuti angka (contoh: tt4154796).',
            'imdb_id.unique' => 'Film dengan IMDb ID ini sudah terdaftar di katalog.',
            'tmdb_id.integer' => 'TMDB ID harus berupa angka bulat positif.',
            'remote_poster_url.url' => 'URL poster eksternal harus berupa alamat http/https yang valid.',
            'duration_minutes.required' => 'Durasi film wajib diisi untuk status Now Playing.',
            'duration_minutes.min' => 'Durasi film harus lebih dari 0 menit.',
            'synopsis.required' => 'Sinopsis wajib diisi untuk status Now Playing.',
            'poster.required' => 'Poster vertikal wajib diunggah (atau gunakan URL thumbnail API) untuk status Now Playing.',
            'poster.image' => 'Poster harus berupa berkas gambar yang valid.',
            'poster.mimes' => 'Format poster harus JPEG, PNG, atau WebP.',
            'poster.max' => 'Ukuran poster maksimal 2 MB.',
            'casts.*.actor_name.required' => 'Nama pemeran wajib diisi.',
            'casts.*.avatar.image' => 'Foto pemeran harus berupa gambar yang valid.',
            'casts.*.avatar.mimes' => 'Format foto pemeran harus JPEG, PNG, atau WebP.',
            'casts.*.avatar.max' => 'Ukuran foto pemeran maksimal 1 MB.',
        ];
    }

    protected function movie(): ?Movie
    {
        return null;
    }

    protected function hasReusablePoster(?Movie $movie): bool
    {
        return $movie !== null
            && ! $this->boolean('remove_poster')
            && $movie->poster_path !== null
            && trim($movie->poster_path) !== '';
    }

    protected function hasValidRemotePosterUrl(): bool
    {
        return $this->isValidHttpUrl($this->input('remote_poster_url'));
    }

    protected function hasValidTrailerThumbnailUrl(?Movie $movie): bool
    {
        $rawUrl = $this->exists('trailer_thumbnail_url')
            ? $this->input('trailer_thumbnail_url')
            : ($movie instanceof Movie ? $movie->trailer_thumbnail_url : null);

        return $this->isValidHttpUrl($rawUrl);
    }

    private function isValidHttpUrl(mixed $rawUrl): bool
    {
        $candidateUrl = is_string($rawUrl) ? trim($rawUrl) : '';

        if ($candidateUrl === '' || filter_var($candidateUrl, FILTER_VALIDATE_URL) === false) {
            return false;
        }

        $scheme = strtolower((string) parse_url($candidateUrl, PHP_URL_SCHEME));

        return in_array($scheme, ['http', 'https'], true);
    }

    private function extractYoutubeId(string $value): string
    {
        $trimmed = trim($value);

        if (preg_match('/(?:youtube\.com\/(?:watch\?v=|embed\/|shorts\/)|youtu\.be\/)([A-Za-z0-9_-]{11})/', $trimmed, $matches) === 1) {
            return $matches[1];
        }

        return $trimmed;
    }
}
