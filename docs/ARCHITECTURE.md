# Arsitektur Sistem — Cinema Ticket

**Versi Dokumen:** 1.0  
**Tanggal:** 7 Desember 2026  
**Proyek:** `cinema-ticket`  
**Acuan Utama:** [`docs/PRD.md`](./PRD.md) · [`DESIGN.md`](../DESIGN.md) · [`docs/ui-principt-reference.png`](./ui-principt-reference.png)  
**Dokumen Terkait:** [`docs/DATABASE_SCHEMA.md`](./DATABASE_SCHEMA.md)

---

## 1. Ikhtisar Arsitektur & Stack Teknologi

### 1.1 Stack Aktual Terverifikasi
Berdasarkan [`composer.json`](../composer.json) dan [`package.json`](../package.json), aplikasi dibangun di atas *stack* berikut:

| Lapisan | Teknologi & Versi Terpasang | Peran dalam Sistem |
|---|---|---|
| **Runtime & Backend** | PHP `^8.3` (runtime `8.5`) · Laravel Framework `^13.17` | Routing, validasi, otorisasi, transaksi DB, scheduler, HTTP Client, filesystem privat |
| **Bridge & Routing SPA** | Inertia.js Laravel `^3.0` · `@inertiajs/react ^3.0.0` · `@inertiajs/vite ^3.0.0` | Server-driven SPA tanpa API REST terpisah untuk halaman UI |
| **Typed Route Bridge** | Laravel Wayfinder `^0.1.14` · `@laravel/vite-plugin-wayfinder ^0.1.3` | Menghasilkan fungsi TypeScript terketik untuk controller & named routes (`@/actions`, `@/routes`) |
| **Frontend UI** | React `^19.2.0` · TypeScript `^5.7.2` · Tailwind CSS `^4.0.0` | Implementasi Soft UI 3 kolom (`DESIGN.md`) dan panel backoffice Admin |
| **Bundler & Quality** | Vite Plus (`vite-plus`) · Laravel Pint `^1.27` · Larastan `^3.9` (Level 7) | Kompilasi aset, formatting standar Laravel, static analysis ketat |
| **Testing** | Pest `^5.3` · `pest-plugin-laravel ^5.0` | Feature & Unit tests untuk konkurensi kursi, state machine, RBAC, dan KinoCheck fake |

### 1.2 Keputusan Arsitektur: Monolith Modern (Laravel 13 + Inertia v3 + Wayfinder)
Aplikasi menggunakan **monolith modular berbasis Inertia v3** tanpa memisahkan backend dan frontend ke repositori atau *microservice* terpisah.

**Alasan & Trade-off:**
- **Kecepatan & Konsistensi:** Validasi, otorisasi session Laravel, transaksi kursi atomik, dan rendering React berbagi kontrak tipe melalui Inertia props serta Wayfinder (menghilangkan kebutuhan token JWT/CORS/OpenAPI duplikat untuk UI internal).
- **Batasan Konkurensi:** Karena seluruh operasi checkout kursi berjalan pada satu database relasional dengan transaksi ACID (`DB::transaction`), pencegahan *double-booking* dapat dijamin langsung pada level database tanpa *distributed lock* eksternal.
- **Keterbatasan yang Diterima:** Jika di masa depan dibutuhkan aplikasi *mobile native* atau *POS* pihak ketiga, lapisan `Actions`/`Services` yang sudah terpisah dari controller dapat langsung diekspos lewat route `/api/v1/*` dan `JsonResource` tanpa menulis ulang logika bisnis.

### 1.3 Pembagian Lapisan Aplikasi (Backend)
Untuk menjaga controller tetap ramping dan mendukung analisis statis Larastan Level 7, alur permintaan backend dibagi menjadi 4 lapisan tegas:

```
HTTP Request
   │
   ▼
[1. Controller]          ── Menerima request tervalidasi, memanggil Action/Query, mengembalikan Inertia::render() / Redirect
   │
   ▼
[2. FormRequest / Policy]── Validasi payload & file upload (FormRequest) + otorisasi akses resource (Policy / Middleware)
   │
   ▼
[3. Action / Service]    ── Logika bisnis atomik (DB::transaction + lock), state transition, integrasi KinoCheck & Storage
   │
   ▼
[4. Model / Enum]        ── Eloquent relasi, scopes, PHP Backed Enums, casts, integritas skema DB
```

**Aturan Lapisan:**
- **Controller** tidak boleh berisi query kompleks, logika transaksi DB, atau panggilan `Http::get()` langsung.
- **Action** (`app/Actions/...`) merepresentasikan satu kasus penggunaan tunggal (contoh: `CreateBookingAction`, `ApproveBookingPaymentAction`, `ExpirePendingBookingsAction`).
- **Service / Client** (`app/Services/...`) membungkus integrasi eksternal atau utilitas lintas-domain (contoh: `KinoCheckClient`, `SeatMapBuilder`, `PaymentProofStorage`).
- **Inertia v3 Compliance:** Tidak menggunakan `Axios` (sudah dihapus di Inertia v3); gunakan `useForm`, `<Form>`, `router`, atau `useHttp` bawaan `@inertiajs/react`, serta `Inertia::defer()` (dengan skeleton loading) / `Inertia::optional()` (bukan `Inertia::lazy()`).

---

## 2. Arsitektur High-Level

- **Client (React 19 + Inertia v3 + Tailwind v4):** `CustomerUI` (3 kolom `DESIGN.md`) dan `AdminUI` berkomunikasi lewat Wayfinder (`@/actions`, `@/routes`) ke `WebRouter`.
- **Backend (Laravel 13):** `WebRouter` (`auth`, `admin`) → `Customer`/`Admin` Controllers → `Actions` (`DB::transaction` + `lockForUpdate`) & `KinoCheckClient` (HTTP Client + Cache + Fallback). Hanya backend Admin yang memanggil `https://api.kinocheck.com/`.
- **Infra & Storage:** DB relasional (SQLite dev / MySQL or PostgreSQL prod), disk `public` (poster, avatar, QR metode bayar), disk `local` privat (`storage/app/private/payment-proofs`), dan Scheduler 1-menit (`bookings:expire-pending`).

---

## 3. Struktur Direktori Target *(Blueprint — Belum Diimplementasikan)*

> [!NOTE]
> Saat ini repo masih berupa kerangka awal Laravel 13 (`User.php`, `welcome.tsx`, 3 migrasi bawaan). Pohon direktori di bawah adalah **target arsitektur** yang akan dibuat saat implementasi, bukan daftar file yang sudah ada.

Struktur mengikuti konvensi standar Laravel 13 tanpa menambah *root folder* baru di luar `app/`, `config/`, `database/`, `resources/`, `routes/`, dan `tests/`.

### 3.1 Struktur Backend (`app/`)

```text
app/
├── Console/Commands/
│   └── ExpirePendingBookingsCommand.php     # Scheduler pelepasan kursi kedaluwarsa
├── Enums/
│   ├── BookingStatus.php                    # pending_payment, waiting_verification, confirmed, rejected, expired, cancelled
│   ├── MovieSource.php                      # kinocheck, manual
│   ├── MovieStatus.php                      # draft, now_playing, coming_soon, archived
│   ├── PaymentMethodType.php                # bank_transfer, ewallet, qris
│   ├── PaymentVerificationStatus.php        # pending, approved, rejected
│   ├── SeatLockStatus.php                   # reserved, buyout, released
│   ├── SeatSide.php                         # left, right
│   ├── SeatType.php                         # regular, vip
│   ├── ShowtimeStatus.php                   # active, cancelled
│   └── UserRole.php                         # customer, admin
├── Http/
│   ├── Controllers/
│   │   ├── Auth/                            # Login, Register, Logout
│   │   ├── Customer/                        # Modul Pembeli
│   │   │   ├── BookingPageController.php    # Layar utama 3 kolom (DESIGN.md)
│   │   │   ├── BookingController.php        # Checkout, halaman bayar, cancel
│   │   │   ├── LocationController.php       # Pilih lokasi bioskop aktif
│   │   │   ├── MovieCatalogController.php   # Menu Movies/Reel & Search
│   │   │   ├── PaymentProofController.php   # Upload & stream terotorisasi bukti bayar
│   │   │   ├── SettingsController.php       # Profil, password, default cinema
│   │   │   └── TicketController.php         # Menu Tickets & E-Ticket detail
│   │   └── Admin/                           # Modul Admin
│   │       ├── CinemaController.php         # Lokasi bioskop
│   │       ├── DashboardController.php      # Ringkasan antrean & omzet
│   │       ├── KinoCheckController.php      # Proxy pencarian/trending KinoCheck
│   │       ├── MovieController.php          # CRUD film lokal (+ cast)
│   │       ├── PaymentMethodController.php  # Bank, E-Wallet, QR Code
│   │       ├── PaymentVerificationController.php # Approve / Reject bukti bayar
│   │       ├── ShowtimeController.php       # CRUD jadwal tayang & harga
│   │       └── StudioController.php         # CRUD studio & generator kursi R1–R7 + VIP
│   ├── Middleware/
│   │   ├── EnsureUserIsAdmin.php            # Proteksi role admin (403 untuk customer)
│   │   └── HandleInertiaRequests.php        # Shared props (auth.user, activeCinema, currency)
│   └── Requests/
│       ├── Admin/                           # StoreMovieRequest, StoreShowtimeRequest, RejectPaymentRequest, dll.
│       └── Customer/                        # StoreBookingRequest, StorePaymentProofRequest, dll.
├── Actions/
│   ├── Admin/
│   │   ├── ApproveBookingPaymentAction.php  # Transisi waiting_verification -> confirmed + BUYOUT + E-Ticket
│   │   ├── GenerateStudioSeatsAction.php    # Generator kursi R1–R7 (8+8/9+9) & VIP (4+4)
│   │   ├── RejectBookingPaymentAction.php   # Transisi waiting_verification -> rejected + release kursi
│   │   └── SaveMovieAction.php              # Simpan film + sinkronisasi movie_casts & poster
│   └── Booking/
│       ├── CancelBookingAction.php          # Pembatalan oleh customer saat pending_payment
│       ├── CreateBookingAction.php          # Transaksi atomik hold kursi RESERVED (15 menit)
│       ├── ExpirePendingBookingsAction.php  # Batch expire oleh scheduler
│       └── SubmitPaymentProofAction.php     # Upload private proof + transisi waiting_verification
├── Models/
│   ├── Booking.php
│   ├── BookingSeat.php
│   ├── Cinema.php
│   ├── Movie.php
│   ├── MovieCast.php
│   ├── Payment.php
│   ├── PaymentMethod.php
│   ├── Seat.php
│   ├── Showtime.php
│   ├── Studio.php
│   └── User.php
├── Policies/
│   ├── BookingPolicy.php                    # Kepemilikan booking, upload proof, lihat e-ticket & file bukti
│   └── AdminPolicy.php                      # Gate tambahan aksi administratif
└── Services/
    ├── BookingCodeGenerator.php             # Generator booking_code & eticket_code unik
    ├── KinoCheck/
    │   ├── KinoCheckClient.php              # Adapter HTTP + normalisasi payload + rate limit guard
    │   ├── KinoCheckException.php           # Domain exception untuk fallback UI
    │   └── MovieMetadataDTO.php             # DTO hasil mapping KinoCheck -> Form film lokal
    ├── SeatMapBuilder.php                   # Merakit struktur Row/Seat sesuai kontrak DESIGN.md
    └── Storage/
        └── MediaStorageService.php          # Abstraksi disk public vs private + cleanup
```

### 3.2 Struktur Frontend (`resources/js/`)

```text
resources/js/
├── actions/                  # Auto-generated oleh Wayfinder (jangan diedit manual)
├── routes/                   # Auto-generated oleh Wayfinder (jangan diedit manual)
├── types/
│   ├── booking.ts            # Booking, PaymentMethod, PaymentProof, ETicket
│   ├── cinema.ts             # Cinema, Studio, SeatMapProps, Seat, SeatRow, Showtime
│   ├── movie.ts              # Movie, MovieCast, KinoCheckPreview
│   └── index.ts
├── components/
│   ├── cinema/               # Komponen persis DESIGN.md
│   │   ├── AppShell.tsx      # Rounded app window 28px + 3-col layout + responsive bottom nav
│   │   ├── Sidebar.tsx       # 88px sidebar, Logo shield "M", NavButton, Profile card
│   │   ├── DatePicker.tsx    # 9 DateChips + prev/next arrow
│   │   ├── ScreenGraphic.tsx # Trapesium layar #EDEEF0
│   │   ├── SeatMap.tsx       # R1–R7 + walkway R2/R3 + VIP (4+4) + SeatLegend ("Seats Info")
│   │   ├── MovieDetailPanel.tsx # MovieHero + DurationBadge + Play + Synopsis + CastList + CheckoutBar
│   │   └── TrailerModal.tsx  # Embed YouTube player dari trailer_youtube_id
│   ├── admin/                # Komponen UI backoffice bergaya Soft UI
│   └── ui/                   # Primitif tombol, badge, modal, dialog, file uploader
└── pages/
    ├── auth/                 # Login.tsx, Register.tsx
    ├── customer/
    │   ├── BookingHome.tsx   # Layar utama 3 kolom
    │   ├── Movies.tsx        # Katalog film lokal (Now Playing & Coming Soon)
    │   ├── Search.tsx        # Pencarian film, genre, cast, lokasi
    │   ├── Locations.tsx     # Pemilih lokasi bioskop aktif
    │   ├── BookingPayment.tsx# Countdown 15 menit + instruksi bayar + upload bukti
    │   ├── Tickets.tsx       # Daftar tiket & riwayat pesanan
    │   ├── TicketShow.tsx    # Kartu E-Ticket + alasan penolakan
    │   └── Settings.tsx      # Profil, ganti password, pintasan Admin
    └── admin/
        ├── Dashboard.tsx
        ├── movies/           # Index.tsx, Form.tsx (KinoCheck lookup + manual tabs)
        ├── venues/           # Cinemas & Studios + preview seat layout
        ├── showtimes/        # Schedule management
        ├── payment-methods/  # Bank / E-Wallet / QR Code CRUD
        └── verifications/    # Antrean FIFO waiting_verification + modal preview bukti & reject reason
```

---

## 4. Arsitektur Integrasi KinoCheck API (Khusus Halaman Admin)

### 4.1 Prinsip Batas Integrasi
1. **Admin-Only:** Browser pembeli dan seluruh endpoint pembeli **tidak pernah** menghubungi `https://api.kinocheck.com/`. Pembeli 100% membaca database lokal (`movies` & `movie_casts`).
2. **Alur Default yang Disarankan + Fallback Manual:** Di form Tambah Film Admin, pencarian KinoCheck tampil sebagai tab/panel utama, namun opsi **"Input Manual Tanpa KinoCheck"** selalu tersedia dan otomatis dianjurkan jika API mengalami *timeout*, HTTP `429`, atau gangguan jaringan.

### 4.2 Verifikasi Kontrak Endpoint KinoCheck API
Berdasarkan verifikasi aktual terhadap `https://api.kinocheck.com/`:

| Kebutuhan Admin | Endpoint & Query Parameter | Perilaku & Struktur Respons Aktual |
|---|---|---|
| **Film Trending** | `GET /trailers/trending?language=en&limit=20&page=1` | Mengembalikan JSON object dengan kunci numerik `"0"`, `"1"`, ... dan blok `"_metadata"` (`limit`, `page`, `total_pages`, `total_count`). Setiap item berisi `youtube_video_id`, `youtube_thumbnail`, `thumbnail`, `genres`, `main_genre`, dan `resource` (`type`, `id`, `imdb_id`, `tmdb_id`). |
| **Trailer Terbaru** | `GET /trailers/latest?language=en&limit=20&page=1` | Struktur identik dengan `/trailers/trending`. **Penting:** Item dapat berupa `resource.type = "movie"` maupun `"show"`, sehingga `KinoCheckClient` wajib memfilter hanya `resource.type === 'movie'`. |
| **Filter Genre** | `GET /trailers?language=en&genres={genre}&limit=20&page=1` | Struktur identik; berguna untuk menyaring daftar trailer berdasarkan genre berbahasa Inggris. |
| **Lookup Film Spesifik** | `GET /movies?id={kinocheck_id}&language=en&categories=Trailer`<br>atau `?tmdb_id={tmdb_id}&language=en&categories=Trailer`<br>atau `?imdb_id={imdb_id}&language=en&categories=Trailer` | Mengembalikan objek film tunggal: `id`, `type`, `tmdb_id`, `imdb_id`, `language`, `title`, `release_year`, `release_date`, `url`, `trailer` (`youtube_video_id`, `youtube_thumbnail`, `thumbnail`, `genres`, `main_genre`), `videos[]`, dan `recommendations[]`. |

> [!WARNING]
> **Quirk HTTP 200 Error pada KinoCheck API:** Saat film tidak ditemukan (misal `tmdb_id` tidak ada di KinoCheck), endpoint `/movies` tetap mengembalikan **HTTP status `200`** dengan payload JSON `{"error": "Error", "message": "movie not found", "path": "..."}`. `KinoCheckClient` **wajib** memeriksa `! $response->successful() || isset($data['error'])` sebelum melakukan mapping DTO.

### 4.3 Implementasi `KinoCheckClient` (Timeout, Cache, Rate Limit 1.000 Req/Hari)
Konfigurasi disimpan di `config/services.php` (`services.kinocheck`):
- `base_url`: `env('KINOCHECK_BASE_URL', 'https://api.kinocheck.com')`
- `api_key`: `env('KINOCHECK_API_KEY')` (opsional; dikirim sebagai header `X-Api-Key` bila tersedia, atau mode publik gratis `≤ 1.000 req/hari` bila kosong)
- `timeout_seconds`: `8` (`connectTimeout(3)`)
- `cache_ttl_list`: `1800` detik (30 menit untuk `/trailers/trending` & `/trailers/latest`)
- `cache_ttl_movie`: `43200` detik (12 jam untuk `/movies?...`)

**Mekanisme Hemat Kuota & Resiliensi:**
1. **Caching Berlapis:** Kunci cache dinormalisasi (contoh: `kinocheck:trending:en:p1:l20`, `kinocheck:movie:tmdb:359724:en`). Request ulang Admin untuk film yang sama tidak menghabiskan kuota API harian.
2. **Circuit Breaker Rate-Limit:** Jika KinoCheck merespons HTTP `429`, klien menyimpan flag cache `kinocheck:rate_limited` selama 15 menit dan melempar `KinoCheckException('Kuota harian API tercapai, silakan gunakan input manual.')` sehingga server tidak terus membombardir API.
3. **Retry Terbatas:** Maksimal `retry(1, 200)` hanya pada kegagalan koneksi / `5xx`, bukan pada `404` atau `429`.

### 4.4 Pemetaan Field KinoCheck → Form Film Lokal

| Field dari KinoCheck (`/movies` atau `/trailers/*`) | Field Target Tabel `movies` | Aturan Transformasi & Catatan |
|---|---|---|
| `id` (atau `resource.id`) | `kinocheck_id` | String pendek unik (mis. `"afx"`). `source` diset `'kinocheck'`. |
| `tmdb_id` (atau `resource.tmdb_id`) | `tmdb_id` | Unsigned big integer, nullable. |
| `imdb_id` (atau `resource.imdb_id`) | `imdb_id` | String (mis. `"tt1950186"`), nullable. |
| `title` | `title` | Untuk `/movies` diambil langsung; untuk daftar `/trailers/*` diambil dari judul bersih atau lookup detail `/movies?id=...` saat dipilih. |
| `release_date` / `release_year` | `release_date`, `release_year` | `release_date` format `YYYY-MM-DD`; `release_year` di-cast integer (mis. `2019`). |
| `trailer.genres` / `genres` | `genres` | Array JSON string (mis. `["Action", "Drama", "Biography"]`). |
| `trailer.youtube_video_id` / `youtube_video_id` | `trailer_youtube_id` | Digunakan oleh `TrailerModal` (`https://www.youtube-nocookie.com/embed/{id}`). |
| `trailer.url` / `url` | `trailer_url` | URL referensi trailer/film. |
| `trailer.youtube_thumbnail` / `thumbnail` | `trailer_thumbnail_url` | Disimpan sebagai preview 16:9 di Admin (bukan poster vertikal pembeli). |
| *(Tidak tersedia di KinoCheck)* | `synopsis` | **Wajib diisi Admin** sebelum status bisa menjadi `now_playing`. |
| *(Tidak tersedia di KinoCheck)* | `duration_minutes` | **Wajib diisi Admin** (`> 0`), tampil sebagai badge `122 min`. |
| *(Tidak tersedia di KinoCheck)* | `poster_path` | **Wajib diunggah Admin** (poster vertikal ~2:3 untuk `MovieHero`). |
| *(Tidak tersedia di KinoCheck)* | `movie_casts` (relasi) | **Diisi Admin** (nama pemeran + upload foto avatar atau placeholder inisial). |

**Validasi Publikasi Film:**
- Film boleh disimpan sebagai `draft` atau `coming_soon` meski 4 field lokal belum lengkap.
- Transisi ke status `now_playing` atau pembuatan `showtime` aktif **ditolak oleh FormRequest** bila `synopsis`, `duration_minutes`, atau `poster_path` masih kosong.

---

## 5. Desain Konkurensi & Siklus Hidup Kursi (`AVAILABLE` ↔ `RESERVED` → `BUYOUT`)

### 5.1 Strategi Anti Double-Booking (Defense in Depth)
Untuk menjamin **zero double-booking** lintas SQLite (development) maupun MySQL/PostgreSQL (production), sistem menerapkan **3 lapis proteksi sekaligus**:

1. **Lapis 1 — Pessimistic Locking pada Transaksi Database (`DB::transaction`):**
   - Saat `CreateBookingAction` dijalankan, server membuka transaksi DB dan melakukan `Showtime::query()->whereKey($showtimeId)->lockForUpdate()->firstOrFail()`.
   - Mengunci baris `showtimes` yang sama bertindak sebagai *per-showtime mutex* sehingga dua permintaan checkout bersamaan untuk jadwal yang sama diserialisasikan oleh mesin DB (di SQLite, write-transaction juga otomatis mengeksklusifkan writer lain).
2. **Lapis 2 — Pengecekan Status Aktif di Dalam Transaksi:**
   - Di dalam transaksi terkunci, server memeriksa apakah salah satu `seat_id` yang diminta sudah memiliki baris di `booking_seats` untuk `showtime_id` tersebut dengan `is_active = 1` (status `reserved` atau `buyout`), atau apakah `showtime.status !== 'active'` atau `showtime.starts_at <= now()`.
   - Jika ada yang terambil, lempar `SeatUnavailableException` (HTTP 422 / Inertia validation error dengan daftar kode kursi yang bentrok) agar frontend langsung menyegarkan `SeatMap`.
3. **Lapis 3 — Database Unique Constraint pada Kolom Nullable `is_active`:**
   - Tabel `booking_seats` memiliki constraint **`UNIQUE (showtime_id, seat_id, is_active)`**.
   - Saat kursi dikunci (`reserved` atau `buyout`), kolom `is_active` bernilai `1`.
   - Saat kursi dilepas (`released` karena booking `expired`, `rejected`, atau `cancelled`), kolom `is_active` diubah menjadi **`NULL`**.
   - Karena standar SQL (SQLite, MySQL, PostgreSQL) memperlakukan `NULL` sebagai nilai berbeda pada indeks unik, kursi yang sudah dilepas dapat dipesan kembali oleh pembeli lain (yang kembali menyisipkan `is_active = 1`) tanpa menabrak constraint, sementara dua booking aktif **mustahil** mengunci `(showtime_id, seat_id, 1)` bersamaan pada level database!

**Trade-off Alternatif:**
- *Opsi lain* adalah tabel `showtime_seats` terpisah yang men-generate 132–134 baris per showtime saat jadwal dibuat. Kami memilih `booking_seats` dengan `is_active` nullable karena: (a) menghindari pembengkakan tabel ribuan baris kursi kosong saat banyak jadwal dibuat, (b) menjaga jejak historis pesanan `expired`/`rejected` dalam satu tabel bersama snapshot harga `unit_price`, dan (c) query status peta kursi tetap cukup memindai indeks kecil `(showtime_id, is_active = 1)`.

### 5.2 Mekanisme Hold Timer (`expires_at`) & Pengecualian `waiting_verification`
- **Hold Awal (`pending_payment`):** Ketika checkout sukses, `bookings.expires_at` diset `now()->addMinutes(config('cinema.booking_hold_minutes', 15))`.
- **Upload Bukti (`waiting_verification`):**
  - `SubmitPaymentProofAction` berjalan dalam `DB::transaction` dengan `Booking::whereKey($booking->id)->lockForUpdate()->firstOrFail()`.
  - Memvalidasi `$booking->status === BookingStatus::PendingPayment && now()->lte($booking->expires_at)`.
  - Jika masih valid: menyimpan file bukti ke disk privat, membuat record `payments`, mengubah `bookings.status` → `waiting_verification`, mencatat `submitted_at = now()`, dan **menghentikan keberlakuan timer kedaluwarsa** (`expires_at` dibiarkan sebagai riwayat atau dinonaktifkan secara semantik oleh status `waiting_verification`).
- **Scheduler Pembersihan (`bookings:expire-pending`):**
  - Didaftarkan di `routes/console.php` dengan `Schedule::command('bookings:expire-pending')->everyMinute()->withoutOverlapping()`.
  - Hanya memilih booking dengan kondisi ketat:
    `WHERE status = 'pending_payment' AND expires_at < now()`
  - Memproses tiap booking (atau batch kecil per ID) **di dalam `DB::transaction` + `lockForUpdate()`**, mengecek ulang `$booking->status === BookingStatus::PendingPayment` (menjamin *race condition* dengan user yang mengunggah bukti di detik terakhir tidak pernah menimpa `waiting_verification`!), lalu mengubah status booking → `expired` dan seluruh `booking_seats` terkait → `lock_status = 'released', is_active = null`.
  - Pesanan berstatus `waiting_verification`, `confirmed`, `rejected`, `expired`, dan `cancelled` **dikecualikan secara mutlak**.

### 5.3 Diagram State Machine (Booking & Kursi)

```mermaid
stateDiagram-v2
    [*] --> pending_payment : Checkout atomik sukses\n[Seat -> RESERVED, is_active = 1]\n[expires_at = +15 menit]

    pending_payment --> waiting_verification : Pembeli upload bukti bayar\nsebelum expires_at\n[Timer STOP, Seat tetap RESERVED]
    pending_payment --> expired : Scheduler (expires_at < now())\n[Seat -> AVAILABLE, is_active = NULL]
    pending_payment --> cancelled : Pembeli membatalkan pesanan\n[Seat -> AVAILABLE, is_active = NULL]

    waiting_verification --> confirmed : Admin Approve\n[Seat -> BUYOUT, is_active = 1]\n[Terbit eticket_code]
    waiting_verification --> rejected : Admin Reject (+ alasan wajib)\n[Seat -> AVAILABLE, is_active = NULL]

    confirmed --> [*]
    rejected --> [*]
    expired --> [*]
    cancelled --> [*]
```

> **Penting:** Peta relasi `booking_seats.is_active` (nullable unique) dijelaskan rinci di [`docs/DATABASE_SCHEMA.md`](./DATABASE_SCHEMA.md); diagram di bawah merangkum alur runtime end-to-end.

---

## 6. Sequence Diagram Booking hingga Verifikasi Pembayaran Manual

```mermaid
sequenceDiagram
    actor U as Pembeli (React UI)
    participant C as BookingController / ProofController
    participant A as Booking Actions
    participant DB as Database (ACID)
    participant S as Private Storage
    actor AD as Admin (Verification UI)

    U->>C: POST /bookings (showtime_id, seat_ids[])
    C->>A: CreateBookingAction
    A->>DB: BEGIN + lockForUpdate(showtime)
    DB-->>A: Cek booking_seats (is_active=1) kosong
    A->>DB: INSERT bookings (pending_payment, expires_at=+15m)
    A->>DB: INSERT booking_seats (reserved, is_active=1)
    A->>DB: COMMIT
    C-->>U: Redirect ke /bookings/{booking} (Countdown + Metode Aktif)

    Note over U,S: Pembeli memilih Bank/E-Wallet/QRIS lalu transfer manual
    U->>C: POST /bookings/{booking}/payment-proof (file, method_id)
    C->>A: SubmitPaymentProofAction
    A->>DB: BEGIN + lockForUpdate(booking)
    alt status == pending_payment AND now() <= expires_at
        A->>S: Simpan file UUID ke disk 'local' (app/private/payment-proofs)
        A->>DB: INSERT payments (status=pending)
        A->>DB: UPDATE bookings SET status='waiting_verification', submitted_at=now()
        A->>DB: COMMIT
        C-->>U: Redirect ke /tickets/{booking} ("Menunggu Verifikasi Admin")
    else Sudah melewati expires_at
        A->>DB: ROLLBACK
        C-->>U: Error 422 "Batas waktu pembayaran telah habis"
    end

    Note over AD,DB: Admin memeriksa antrean FIFO waiting_verification
    AD->>C: GET /bookings/{booking}/payment-proof/file
    C-->>AD: Stream file dari disk 'local' (Policy: isAdmin)

    alt Admin Menyetujui (Approve)
        AD->>C: POST /admin/verifications/{booking}/approve
        C->>DB: BEGIN + lockForUpdate(booking)
        C->>DB: UPDATE bookings SET status='confirmed', eticket_code=..., verified_by=...
        C->>DB: UPDATE booking_seats SET lock_status='buyout' (is_active tetap 1)
        C->>DB: UPDATE payments SET status='approved'
        C->>DB: COMMIT
        C-->>AD: Flash "Pembayaran disetujui, E-Ticket diterbitkan"
    else Admin Menolak (Reject)
        AD->>C: POST /admin/verifications/{booking}/reject (rejection_reason)
        C->>DB: BEGIN + lockForUpdate(booking)
        C->>DB: UPDATE bookings SET status='rejected', rejection_reason=..., verified_by=...
        C->>DB: UPDATE booking_seats SET lock_status='released', is_active=NULL
        C->>DB: UPDATE payments SET status='rejected'
        C->>DB: COMMIT
        C-->>AD: Flash "Pembayaran ditolak, kursi telah dilepas kembali"
    end
```

---

## 7. Alur Pembayaran Manual & Strategi Penyimpanan Berkas

Merujuk [`config/filesystems.php`](../config/filesystems.php), sistem memanfaatkan pemisahan disk **`public`** (`storage/app/public`, tersambung ke `public/storage`) dan disk **`local`** (`storage/app/private`, tidak dapat diakses langsung lewat web server).

| Jenis Berkas | Disk Laravel | Path Penyimpanan | Aturan Validasi Server | Cara Akses |
|---|---|---|---|---|
| **Poster Film** | `public` | `movies/posters/{uuid}.{ext}` | `image`, MIME `jpeg,png,webp`, maks `2 MB`, rasio dianjurkan vertikal `2:3` | Publik via `/storage/...` |
| **Foto Pemeran (Cast)** | `public` | `movies/casts/{uuid}.{ext}` | `image`, MIME `jpeg,png,webp`, maks `1 MB` | Publik via `/storage/...` |
| **Avatar User** | `public` | `users/avatars/{uuid}.{ext}` | `image`, MIME `jpeg,png,webp`, maks `1 MB` | Publik via `/storage/...` |
| **QR Code Metode Bayar (QRIS)** | `public` | `payment-methods/qr/{uuid}.{ext}` | `image`, MIME `jpeg,png,webp`, maks `2 MB` | Publik saat checkout (metode aktif) |
| **Bukti Pembayaran Pembeli** | **`local` (Privat)** | `payment-proofs/{Y-m}/{uuid}.{ext}` | `file`, MIME `jpeg,png,webp,pdf` (validasi *magic bytes* Laravel `File::types`), maks `5 MB` | **Hanya via route terotorisasi** `GET /bookings/{booking}/payment-proof/file` dengan `BookingPolicy::viewProof` |

**Aturan Keamanan Upload & Streaming:**
1. Nama file asli dari user **tidak pernah** dipakai di filesystem; selalu diganti dengan `Str::uuid() . '.' . $file->guessExtension()`.
2. Route streaming bukti bayar menambahkan header `X-Content-Type-Options: nosniff`, `Cache-Control: private, no-store`, dan `Content-Disposition: inline; filename="proof-{booking_code}.{ext}"`.
3. Jika `SubmitPaymentProofAction` gagal menyimpan record DB setelah file tertulis, file yang baru diupload dihapus di blok `catch` agar tidak meninggalkan *orphan file*.
4. Saat Admin mengubah gambar QR Code metode pembayaran atau mengganti poster film, file lama dihapus setelah transaksi DB berhasil.

---

## 8. Kontrak Routing, Middleware, & Inertia Props (Wayfinder + `DESIGN.md`)

### 8.1 Daftar Grup Route Utama
Seluruh halaman menggunakan web routes di `routes/web.php` (dapat dipecah ke `routes/admin.php` & `routes/auth.php` yang di-require dari `routes/web.php`) dan menghasilkan tipe otomatis ke `resources/js/actions/` dan `resources/js/routes/` lewat plugin Vite Wayfinder.

#### A. Rute Publik & Pembeli
| Method & URI | Route Name | Middleware | Tujuan |
|---|---|---|---|
| `GET /` | `home` | `web` | Layar pemesanan utama 3 kolom `DESIGN.md` (`?cinema=&movie=&date=&showtime=`) |
| `GET /movies` | `movies.index` | `web` | Katalog film lokal (*Now Playing* & *Coming Soon*) |
| `GET /search` | `movies.search` | `web` | Pencarian film lokal berdasarkan judul, genre, cast, atau lokasi |
| `GET /locations` | `locations.index` | `web` | Pemilih cabang bioskop aktif (mengubah query/session lokasi aktif) |
| `GET /login`, `POST /login`, `GET /register`, `POST /register` | `login`, `register`, ... | `guest` | Autentikasi pembeli/admin (mempertahankan intended URL checkout) |
| `POST /logout` | `logout` | `auth` | Keluar sesi |
| `POST /bookings` | `bookings.store` | `auth` | Checkout atomik → membuat booking `pending_payment` + hold `RESERVED` |
| `GET /bookings/{booking}` | `bookings.show` | `auth` + `Policy` | Halaman pembayaran manual (countdown 15 menit + daftar metode aktif + form upload) |
| `POST /bookings/{booking}/payment-proof` | `bookings.payment-proof.store` | `auth` + `Policy` | Unggah bukti pembayaran ke disk privat → `waiting_verification` |
| `POST /bookings/{booking}/cancel` | `bookings.cancel` | `auth` + `Policy` | Pembatalan manual oleh pembeli saat status masih `pending_payment` |
| `GET /bookings/{booking}/payment-proof/file` | `bookings.payment-proof.file` | `auth` + `Policy` | Stream terotorisasi bukti pembayaran (pemilik atau Admin) |
| `GET /tickets` | `tickets.index` | `auth` | Daftar pesanan & tiket pembeli (aktif, menunggu, riwayat) |
| `GET /tickets/{booking}` | `tickets.show` | `auth` + `Policy` | Detail E-Ticket (`confirmed`) atau info penolakan (`rejected`) |
| `GET /settings`, `PATCH /settings`, `PATCH /settings/password` | `settings.*` | `auth` | Pengaturan akun, avatar, lokasi default, dan pintasan Panel Admin |

#### B. Rute Admin (`prefix: /admin`, `name: admin.`, `middleware: ['auth', 'admin']`)
| Method & URI | Route Name | Tujuan |
|---|---|---|
| `GET /admin` | `admin.dashboard` | Ringkasan operasional: jumlah antrean `waiting_verification`, tiket `BUYOUT`, omzet |
| `GET /admin/kinocheck/trailers` | `admin.kinocheck.trailers` | JSON endpoint Admin untuk fetch `/trailers/trending` & `/trailers/latest` ter-cache |
| `GET /admin/kinocheck/lookup` | `admin.kinocheck.lookup` | JSON endpoint Admin untuk lookup `id` / `tmdb_id` / `imdb_id` |
| `Resource /admin/movies` | `admin.movies.*` | CRUD film lokal + upload poster vertikal + CRUD `movie_casts` |
| `Resource /admin/cinemas` | `admin.cinemas.*` | CRUD lokasi bioskop |
| `Resource /admin/studios` | `admin.studios.*` | CRUD studio + auto-generate template kursi `R1–R7` & `VIP` |
| `Resource /admin/showtimes` | `admin.showtimes.*` | CRUD jadwal tayang (validasi anti-overlap durasi + jeda bersih) & harga |
| `Resource /admin/payment-methods` | `admin.payment-methods.*` | CRUD metode bayar (Bank, E-Wallet, upload QR Code) + toggle aktif |
| `GET /admin/verifications` | `admin.verifications.index` | Antrean FIFO `waiting_verification` + filter tab status lain |
| `GET /admin/verifications/{booking}` | `admin.verifications.show` | Detail verifikasi + preview bukti bayar |
| `POST /admin/verifications/{booking}/approve` | `admin.verifications.approve` | Approve → `confirmed` + `BUYOUT` + terbit `eticket_code` |
| `POST /admin/verifications/{booking}/reject` | `admin.verifications.reject` | Reject + `rejection_reason` wajib → `rejected` + lepas kursi |

### 8.2 Kontrak Inertia Props Halaman Utama (`BookingHome.tsx`)
Struktur props berikut menyelaraskan `SeatMap` di [`DESIGN.md`](../DESIGN.md) dengan kebutuhan lengkap transaksi (`MovieHero`, `DurationBadge`, `DatePicker`, `Full Cast`, `Total Checkout`):

```ts
export interface SharedProps {
    name: string;
    currency: {
        code: 'IDR' | 'USD';
        symbol: string;       // mis. 'Rp' atau '$'
        minorUnit: number;    // 1 untuk IDR, 100 untuk USD
    };
    auth: {
        user: {
            id: number;
            name: string;
            email: string;
            role: 'customer' | 'admin';
            avatar_url: string | null;
            default_cinema_id: number | null;
        } | null;
    };
    flash: {
        success?: string;
        error?: string;
    };
}

export type SeatState = 'available' | 'reserved' | 'buyout' | 'selected';

export interface SeatItem {
    seat_id: number;          // Primary key DB tabel seats
    id: string;               // Kode visual & checkout: 'R1-S1' .. 'R8-S5'
    row: string;              // 'R1' .. 'R7' | 'VIP'
    number: number;           // Nomor urut dalam baris (1..18 atau 1..8)
    state: Exclude<SeatState, 'selected'>; // Dari server; 'selected' dikelola UI
    vip: boolean;
    price: number;            // Harga dalam minor unit (regular_price / vip_price)
}

export interface SeatRow {
    label: string;            // 'R1' .. 'R7' | 'VIP'
    row_code: string;         // 'R1' .. 'R8'
    is_vip: boolean;
    is_inset: boolean;        // true untuk R1 jika konfigurasi studio 8+8
    has_walkway_after: boolean; // true pada baris R2 (celah lorong menuju R3)
    left: SeatItem[];
    right: SeatItem[];
}

export interface BookingHomeProps {
    cinemas: Array<{ id: number; name: string; city: string }>;
    activeCinema: { id: number; name: string; city: string } | null;
    movies: Array<{ id: number; title: string; slug: string; poster_url: string }>;
    activeMovie: {
        id: number;
        title: string;
        duration_minutes: number;      // Tampil sebagai "122 min"
        genres: string[];              // Digabung koma di panel detail
        synopsis: string;
        poster_url: string;
        trailer_youtube_id: string | null;
        casts: Array<{
            id: number;
            actor_name: string;
            role_name: string | null;
            avatar_url: string | null;
        }>;
    } | null;
    dateChips: Array<{
        date: string;                  // 'YYYY-MM-DD'
        day_number: string;            // '23'
        weekday_short: string;         // 'Thu'
        has_showtimes: boolean;
        is_active: boolean;
    }>; // Maksimal 9 chip tanggal sesuai DESIGN.md
    todayLabel: string;                // Contoh: 'Monday, October, 13'
    showtimesForDate: Array<{
        id: number;
        starts_at_time: string;        // '19:45'
        studio_name: string;
        regular_price: number;
        vip_price: number;
        is_active: boolean;
    }>;
    activeShowtime: {
        id: number;
        starts_at_time: string;        // '19:45'
        short_date: string;            // '23.10.19' untuk CheckoutBar
        cinema_name: string;           // 'Prospect Mall'
        studio_name: string;
        max_seats_per_booking: number; // Default 6
    } | null;
    seatMap: SeatRow[];                // R1–R7 + VIP
}
```

---

## 9. Keamanan, Observabilitas, & Strategi Pengujian (Pest)

### 9.1 Keamanan & Pencegahan Celah Kritis
1. **RBAC & Proteksi Route Admin:** Semua route `/admin/*` melewati middleware `auth` dan `EnsureUserIsAdmin` (`abort_unless($request->user()?->isAdmin(), 403)`).
2. **Pencegahan IDOR (Insecure Direct Object Reference):**
   - Route `/bookings/{booking}`, `/bookings/{booking}/payment-proof`, `/bookings/{booking}/payment-proof/file`, dan `/tickets/{booking}` menggunakan `BookingPolicy`:
     - `view` / `uploadProof` / `cancel`: `$booking->user_id === $user->id`.
     - `viewProofFile`: `$user->isAdmin() || $booking->user_id === $user->id`.
   - Route model binding menggunakan `booking_code` (atau `id` tetap terikat `BookingPolicy` tanpa membocorkan informasi keberadaan ID milik user lain).
3. **CSRF & Session Security:** Menggunakan proteksi CSRF bawaan Laravel `web` middleware dan session driver `database` dengan regenerasi session ID saat login/logout.
4. **Sanitasi Input & File:** Tidak ada raw SQL tanpa parameter binding; file upload divalidasi MIME aktual + ekstensi aman (`jpg/png/webp/pdf`), non-executable di `storage/app/private`.

### 9.2 Observabilitas & Audit Trail
- **Audit Kolom DB:** Setiap keputusan verifikasi mencatat `bookings.verified_by`, `bookings.verified_at`, `bookings.rejection_reason`, serta `payments.reviewed_by`, `payments.reviewed_at`, `payments.admin_note`.
- **Structured Logging (`Log::channel('stack')`):**
  - Mencatat event domain penting dengan konteks terstruktur (`booking_id`, `booking_code`, `user_id`, `admin_id`, `showtime_id`, `seat_codes`):
    - Pembuatan booking & conflict double-booking.
    - Upload bukti bayar & penolakan karena lewat `expires_at`.
    - Keputusan Approve/Reject oleh Admin (audit verifikasi).
    - Eksekusi `bookings:expire-pending` (jumlah booking expired yang dilepas).
    - Error/rate-limit dari `KinoCheckClient` (tanpa mencatat API key di log).

### 9.3 Strategi Pengujian Otomatis (Pest 5)
Prioritas **Feature Tests** (`tests/Feature/`) dan **Unit Tests** (`tests/Unit/`) sebelum rilis MVP:

| Kelompok Test | Skenario Kunci yang Wajib Diuji |
|---|---|
| **Concurrency & Anti Double-Booking** | Dua user melakukan `POST /bookings` untuk kursi & showtime yang sama → satu sukses (`pending_payment`, kursi `RESERVED`), satu ditolak (`422`); verifikasi constraint `UNIQUE(showtime_id, seat_id, is_active)` menolak sisipan duplikat langsung; verifikasi kursi yang sudah `expired` / `rejected` (`is_active = NULL`) dapat dipesan kembali oleh user baru. |
| **Hold Timer & Pengecualian Verifikasi** | Scheduler `bookings:expire-pending` mengubah `pending_payment` lewat `expires_at` menjadi `expired` dan melepas kursi ke `AVAILABLE`; scheduler **tidak** menyentuh booking `waiting_verification` meski `expires_at` sudah terlewat; upload bukti setelah `expires_at` ditolak `422`. |
| **Verifikasi Pembayaran Admin** | Approve mengubah status → `confirmed`, kursi → `BUYOUT`, menerbitkan `eticket_code` unik; Reject tanpa alasan gagal validasi, Reject dengan alasan mengubah status → `rejected` dan melepaskan kursi ke `AVAILABLE`; double-approve oleh 2 admin paralel ditangani idempoten. |
| **Keamanan File & IDOR** | User A tidak dapat membuka halaman bayar, mengunggah bukti, melihat E-Ticket, atau mengunduh file bukti milik User B (`403`); bukti bayar tersimpan di disk `local` (`private`), bukan `public`; Admin dapat mengakses file bukti User A; upload tipe file terlarang (`.php`, `.exe`, > 5MB) ditolak. |
| **Integrasi KinoCheck & Fallback** | Menggunakan `Http::fake()` untuk mensimulasikan payload `/trailers/trending`, `/movies?tmdb_id=...`, error HTTP 200 `{"error": "Error", "message": "movie not found"}`, HTTP `429`, dan timeout koneksi → memastikan cache bekerja, fallback ke manual mulus, dan validasi menolak publikasi `now_playing` jika sinopsis/durasi/poster lokal masih kosong. |
| **RBAC & Showtime Overlap** | Guest di-redirect ke login saat checkout; User biasa mendapat `403` saat mengakses `/admin/*`; pembuatan dua jadwal overlap pada studio yang sama ditolak. |
