# Skema Database & Spesifikasi Migrasi — Cinema Ticket

**Versi Dokumen:** 1.0  
**Tanggal:** 7 Desember 2026  
**Proyek:** `cinema-ticket`  
**Acuan Utama:** [`docs/PRD.md`](./PRD.md) · [`docs/ARCHITECTURE.md`](./ARCHITECTURE.md) · [`DESIGN.md`](../DESIGN.md)

---

## 1. Entity-Relationship Diagram (ERD)

```mermaid
erDiagram
    users ||--o{ movies : "created_by"
    users ||--o{ bookings : "user_id / verified_by"
    users ||--o{ payments : "reviewed_by"
    cinemas ||--o{ users : "default_cinema_id"

    cinemas ||--|{ studios : "has"
    studios ||--|{ seats : "template"
    studios ||--o{ showtimes : "hosts"

    movies ||--o{ movie_casts : "has"
    movies ||--o{ showtimes : "scheduled_in"

    showtimes ||--o{ bookings : "receives"
    showtimes ||--o{ booking_seats : "locks"
    seats ||--o{ booking_seats : "referenced_by"

    bookings ||--|{ booking_seats : "items"
    bookings ||--o{ payments : "proofs"
    payment_methods ||--o{ payments : "selected_in"
```
*(Spesifikasi lengkap kolom, tipe, indeks, dan constraint setiap tabel ada pada Bagian 3 di bawah.)*

---

## 2. Prinsip Desain & Kompatibilitas Database

### 2.1 Kompatibilitas Lintas Engine (SQLite Dev · MySQL / PostgreSQL Prod)
1. **Hindari Native `ENUM` SQL:** Seluruh kolom status/tipe disimpan sebagai `VARCHAR` (`$table->string('...', 32)`) dan divalidasi lewat **PHP 8 Backed Enums** di model Eloquent + FormRequest. Ini mencegah migrasi `ALTER TABLE` yang rapuh di SQLite maupun MySQL saat nilai enum bertambah.
2. **Hindari Partial Unique Index (`WHERE ...`):** SQLite dan PostgreSQL mendukung `CREATE UNIQUE INDEX ... WHERE`, namun MySQL 8 **tidak mendukungnya**. Oleh karena itu, constraint anti double-booking dirancang memakai kolom nullable `is_active` pada indeks unik komposit standar SQL (`UNIQUE(showtime_id, seat_id, is_active)`), yang berperilaku identik di SQLite, MySQL, dan PostgreSQL.
3. **Foreign Key Constraints di SQLite:** Konfigurasi [`config/database.php`](../config/database.php) sudah mengaktifkan `foreign_key_constraints => true` secara default. Urutan migrasi wajib mengikuti ketergantungan *parent → child*.
4. **Kolom JSON (`genres`, `payment_method_snapshot`):** Disimpan memakai `$table->json(...)` yang didukung oleh SQLite (`TEXT` valid JSON), MySQL 8 (`JSON`), dan PostgreSQL (`JSON`/`JSONB`).

### 2.2 Konvensi Penamaan & Tipe Data Uang
- **Penamaan:** Nama tabel jamak *snake_case* (`movie_casts`, `booking_seats`), foreign key `<singular>_id`, kolom boolean diawali `is_` (`is_active`, `is_inset`), kolom timestamp berakhiran `_at`, dan path file penyimpanan lokal berakhiran `_path`.
- **Representasi Uang (`unsignedBigInteger`):** Seluruh nominal (`regular_price`, `vip_price`, `unit_price`, `total_amount`, `amount`) disimpan sebagai **integer** dalam unit mata uang terkecil yang dikonfigurasi di `config/cinema.php`:
  - Untuk `IDR` (`minor_unit = 1`): nilai `50000` merepresentasikan `Rp 50.000`.
  - Untuk `USD` (`minor_unit = 100`): nilai `6000` merepresentasikan `$ 60.00` (atau `$ 60`).
  - **Alasan:** Menghilangkan galat pembulatan *floating-point* (`float`/`double`), konsisten pada aritmatika penjumlahan kursi, dan portabel lintas SQLite/MySQL/PostgreSQL.

### 2.3 Strategi Timezone & Timestamp
- Seluruh `timestamp` (`starts_at`, `ends_at`, `expires_at`, `created_at`, dll.) disimpan dalam **UTC** di database (`APP_TIMEZONE=UTC`).
- Kolom `cinemas.timezone` (default `'Asia/Jakarta'`) digunakan saat menampilkan jam tayang lokal (mis. `19:45, Prospect Mall`) dan menghitung `show_date` pada `DatePicker` sesuai zona waktu cabang bioskop.
- Perbandingan timer kedaluwarsa (`expires_at < now()`) selalu memakai UTC server sehingga kebal terhadap perbedaan zona waktu klien.

---

## 3. Spesifikasi Lengkap Setiap Tabel

> Catatan: Tabel bawaan starter kit (`password_reset_tokens`, `sessions`, `cache`, `cache_locks`, `jobs`, `job_batches`, `failed_jobs`) telah tersedia di migrasi `0001_01_01_*` dan tetap dipertahankan tanpa perubahan.

### 3.1 `users` (Perluasan dari Migrasi Bawaan)
Menyimpan akun Pembeli (`customer`) dan Pengelola (`admin`).

| Kolom | Tipe Laravel Blueprint | Nullable | Default | Keterangan & Constraint |
|---|---|---|---|---|
| `id` | `$table->id()` | Tidak | Auto | Primary Key |
| `name` | `$table->string('name')` | Tidak | — | Nama lengkap pengguna |
| `email` | `$table->string('email')->unique()` | Tidak | — | Email login unik |
| `email_verified_at` | `$table->timestamp('email_verified_at')->nullable()` | Ya | `null` | Verifikasi email (opsional MVP) |
| `password` | `$table->string('password')` | Tidak | — | Hash bcrypt/argon2 |
| `role` | `$table->string('role', 20)->index()` | Tidak | `'customer'` | Enum `UserRole`: `customer`, `admin` |
| `phone` | `$table->string('phone', 30)->nullable()` | Ya | `null` | Nomor HP/WhatsApp opsional |
| `avatar_path` | `$table->string('avatar_path')->nullable()` | Ya | `null` | Path relatif di disk `public` |
| `default_cinema_id` | `$table->foreignId('default_cinema_id')->nullable()` | Ya | `null` | FK → `cinemas.id` (`nullOnDelete`, ditambah di migrasi setelah `cinemas`) |
| `remember_token` | `$table->rememberToken()` | Ya | `null` | Token remember me |
| `created_at` / `updated_at` | `$table->timestamps()` | Ya | `null` | Timestamp standar |

### 3.2 `cinemas`
Lokasi / cabang bioskop (mis. *Prospect Mall*).

| Kolom | Tipe Laravel Blueprint | Nullable | Default | Keterangan & Constraint |
|---|---|---|---|---|
| `id` | `$table->id()` | Tidak | Auto | Primary Key |
| `name` | `$table->string('name', 120)` | Tidak | — | Nama lokasi (contoh: `Prospect Mall`) |
| `slug` | `$table->string('slug', 140)->unique()` | Tidak | — | Slug URL unik |
| `city` | `$table->string('city', 100)` | Tidak | — | Kota lokasi |
| `address` | `$table->text('address')->nullable()` | Ya | `null` | Alamat lengkap |
| `timezone` | `$table->string('timezone', 64)` | Tidak | `'Asia/Jakarta'` | IANA timezone cabang |
| `is_active` | `$table->boolean('is_active')->index()` | Tidak | `true` | Status aktif di daftar lokasi pembeli |
| `created_at` / `updated_at` | `$table->timestamps()` | Ya | `null` | Timestamp standar |

### 3.3 `studios`
Ruang pemutaran di dalam sebuah bioskop beserta konfigurasi template layout kursi `DESIGN.md`.

| Kolom | Tipe Laravel Blueprint | Nullable | Default | Keterangan & Constraint |
|---|---|---|---|---|
| `id` | `$table->id()` | Tidak | Auto | Primary Key |
| `cinema_id` | `$table->foreignId('cinema_id')->constrained()->cascadeOnDelete()` | Tidak | — | FK → `cinemas.id` |
| `name` | `$table->string('name', 80)` | Tidak | — | Contoh: `Studio 1`, `IMAX Hall` |
| `regular_rows` | `$table->unsignedTinyInteger('regular_rows')` | Tidak | `7` | Jumlah baris reguler (`R1`–`R7`) |
| `r1_seats_per_side` | `$table->unsignedTinyInteger('r1_seats_per_side')` | Tidak | `8` | `8` (layout `ui-principt-reference.png` inset) atau `9` |
| `regular_seats_per_side` | `$table->unsignedTinyInteger('regular_seats_per_side')` | Tidak | `9` | Kursi per sisi pada `R2`–`R7` (`9+9 = 18`) |
| `vip_seats_per_side` | `$table->unsignedTinyInteger('vip_seats_per_side')` | Tidak | `4` | Kursi lebar per sisi baris `VIP`/`R8` (`4+4 = 8`) |
| `total_seats` | `$table->unsignedSmallInteger('total_seats')` | Tidak | `132` | Total kapasitas ter-generate (`132` jika R1 8+8, `134` jika R1 9+9) |
| `is_active` | `$table->boolean('is_active')` | Tidak | `true` | Status operasional studio |
| `created_at` / `updated_at` | `$table->timestamps()` | Ya | `null` | Timestamp standar |

**Indeks & Constraint:**
- `UNIQUE (cinema_id, name)` — nama studio tidak boleh duplikat dalam satu lokasi bioskop.

### 3.4 `seats`
Template fisik kursi per studio yang menopang rendering `SeatMap` di `DESIGN.md` (`R1–R7` + `VIP` / `R8-S5`).

| Kolom | Tipe Laravel Blueprint | Nullable | Default | Keterangan & Constraint |
|---|---|---|---|---|
| `id` | `$table->id()` | Tidak | Auto | Primary Key |
| `studio_id` | `$table->foreignId('studio_id')->constrained()->cascadeOnDelete()` | Tidak | — | FK → `studios.id` |
| `row_label` | `$table->string('row_label', 10)` | Tidak | — | Label tepi UI: `'R1'`..`'R7'`, `'VIP'` |
| `row_code` | `$table->string('row_code', 10)` | Tidak | — | Kode internal/checkout: `'R1'`..`'R7'`, `'R8'` |
| `row_order` | `$table->unsignedTinyInteger('row_order')` | Tidak | — | Urutan baris dari layar (`1`..`8`) |
| `seat_number` | `$table->unsignedTinyInteger('seat_number')` | Tidak | — | Nomor kursi dalam baris (`1`..`18` reguler, `1`..`8` VIP) |
| `side` | `$table->string('side', 10)` | Tidak | — | Enum `SeatSide`: `'left'` \| `'right'` |
| `seat_type` | `$table->string('seat_type', 16)` | Tidak | `'regular'` | Enum `SeatType`: `'regular'` \| `'vip'` |
| `seat_code` | `$table->string('seat_code', 16)` | Tidak | — | Kode tampil & e-ticket, mis. `'R4-S6'`, `'R8-S5'` |
| `is_inset` | `$table->boolean('is_inset')` | Tidak | `false` | `true` untuk baris `R1` bila `8+8` agar ter-render menjorok sesuai referensi |
| `display_order` | `$table->unsignedSmallInteger('display_order')` | Tidak | `0` | Urutan deterministik saat build `SeatMap` |
| `created_at` / `updated_at` | `$table->timestamps()` | Ya | `null` | Timestamp standar |

**Indeks & Constraint:**
- `UNIQUE (studio_id, seat_code)`
- `INDEX (studio_id, row_order, display_order)` — mempercepat rekonstruksi grid kursi tanpa sort berat.

### 3.5 `movies`
Katalog film lokal yang menjadi satu-satunya sumber data halaman pembeli.

| Kolom | Tipe Laravel Blueprint | Nullable | Default | Keterangan & Constraint |
|---|---|---|---|---|
| `id` | `$table->id()` | Tidak | Auto | Primary Key |
| `source` | `$table->string('source', 20)` | Tidak | `'manual'` | Enum `MovieSource`: `'kinocheck'` \| `'manual'` |
| `kinocheck_id` | `$table->string('kinocheck_id', 32)->nullable()->unique()` | Ya | `null` | ID pendek KinoCheck (mis. `'afx'`), cegah impor duplikat |
| `tmdb_id` | `$table->unsignedBigInteger('tmdb_id')->nullable()->index()` | Ya | `null` | ID TMDB dari KinoCheck |
| `imdb_id` | `$table->string('imdb_id', 20)->nullable()->index()` | Ya | `null` | ID IMDb (mis. `'tt1950186'`) |
| `title` | `$table->string('title')` | Tidak | — | Judul film (maks 255) |
| `slug` | `$table->string('slug')->unique()` | Tidak | — | Slug URL unik |
| `release_year` | `$table->unsignedSmallInteger('release_year')->nullable()` | Ya | `null` | Tahun rilis (mis. `2019`) |
| `release_date` | `$table->date('release_date')->nullable()` | Ya | `null` | Tanggal rilis penuh |
| `duration_minutes` | `$table->unsignedSmallInteger('duration_minutes')->nullable()` | Ya | `null` | Durasi menit (wajib `> 0` untuk `now_playing`) |
| `synopsis` | `$table->text('synopsis')->nullable()` | Ya | `null` | Sinopsis cerita (wajib diisi Admin untuk `now_playing`) |
| `poster_path` | `$table->string('poster_path')->nullable()` | Ya | `null` | Path poster vertikal di disk `public` (atau URL tervalidasi) |
| `trailer_youtube_id` | `$table->string('trailer_youtube_id', 32)->nullable()` | Ya | `null` | ID video YouTube (mis. `'HdSN7__uzyM'`) |
| `trailer_url` | `$table->string('trailer_url')->nullable()` | Ya | `null` | URL referensi trailer |
| `trailer_thumbnail_url` | `$table->string('trailer_thumbnail_url')->nullable()` | Ya | `null` | Thumbnail 16:9 dari KinoCheck |
| `genres` | `$table->json('genres')->nullable()` | Ya | `null` | Array string genre, mis. `["Action","Drama","Biography"]` |
| `status` | `$table->string('status', 20)->index()` | Tidak | `'draft'` | Enum `MovieStatus`: `draft`, `now_playing`, `coming_soon`, `archived` |
| `created_by` | `$table->foreignId('created_by')->nullable()->constrained('users')->nullOnDelete()` | Ya | `null` | Admin pembuat entri |
| `created_at` / `updated_at` | `$table->timestamps()` | Ya | `null` | Timestamp standar |

### 3.6 `movie_casts`
Daftar pemeran lokal untuk komponen **Full Cast** (`CastList` / `CastCard` di `DESIGN.md`).

| Kolom | Tipe Laravel Blueprint | Nullable | Default | Keterangan & Constraint |
|---|---|---|---|---|
| `id` | `$table->id()` | Tidak | Auto | Primary Key |
| `movie_id` | `$table->foreignId('movie_id')->constrained()->cascadeOnDelete()` | Tidak | — | FK → `movies.id` |
| `actor_name` | `$table->string('actor_name', 120)` | Tidak | — | Nama aktor/aktris (mis. `Christian Bale`) |
| `role_name` | `$table->string('role_name', 120)->nullable()` | Ya | `null` | Nama karakter (opsional) |
| `avatar_path` | `$table->string('avatar_path')->nullable()` | Ya | `null` | Path foto bulat 36px di disk `public` |
| `sort_order` | `$table->unsignedSmallInteger('sort_order')` | Tidak | `0` | Urutan tampil horizontal |
| `created_at` / `updated_at` | `$table->timestamps()` | Ya | `null` | Timestamp standar |

**Indeks:** `INDEX (movie_id, sort_order)`

### 3.7 `showtimes`
Jadwal tayang film di sebuah studio dengan tarif reguler dan VIP terpisah.

| Kolom | Tipe Laravel Blueprint | Nullable | Default | Keterangan & Constraint |
|---|---|---|---|---|
| `id` | `$table->id()` | Tidak | Auto | Primary Key |
| `movie_id` | `$table->foreignId('movie_id')->constrained()->restrictOnDelete()` | Tidak | — | FK → `movies.id` (film dengan jadwal tidak boleh terhapus paksa) |
| `studio_id` | `$table->foreignId('studio_id')->constrained()->restrictOnDelete()` | Tidak | — | FK → `studios.id` |
| `show_date` | `$table->date('show_date')` | Tidak | — | Tanggal lokal bioskop untuk pengelompokan `DatePicker` |
| `starts_at` | `$table->timestamp('starts_at')` | Tidak | — | Waktu mulai tayang (UTC) |
| `ends_at` | `$table->timestamp('ends_at')` | Tidak | — | Dihitung: `starts_at + duration_minutes + cleaning_buffer` (UTC) |
| `regular_price` | `$table->unsignedBigInteger('regular_price')` | Tidak | — | Harga 1 kursi reguler (`R1–R7`) |
| `vip_price` | `$table->unsignedBigInteger('vip_price')` | Tidak | — | Harga 1 kursi VIP (`R8` / `VIP`) |
| `status` | `$table->string('status', 20)->index()` | Tidak | `'active'` | Enum `ShowtimeStatus`: `'active'` \| `'cancelled'` |
| `created_at` / `updated_at` | `$table->timestamps()` | Ya | `null` | Timestamp standar |

**Indeks:**
- `INDEX (studio_id, status, starts_at, ends_at)` — query validasi anti-overlap jadwal pada studio yang sama.
- `INDEX (movie_id, show_date, status, starts_at)` — query pemuatan `DatePicker` & daftar jam tayang pembeli.

### 3.8 `payment_methods`
Metode pembayaran manual yang dikelola Admin (Transfer Bank, E-Wallet, QR Code / QRIS).

| Kolom | Tipe Laravel Blueprint | Nullable | Default | Keterangan & Constraint |
|---|---|---|---|---|
| `id` | `$table->id()` | Tidak | Auto | Primary Key |
| `name` | `$table->string('name', 100)` | Tidak | — | Label metode (mis. `Bank BCA`, `GoPay`, `QRIS Cinema`) |
| `type` | `$table->string('type', 24)->index()` | Tidak | — | Enum `PaymentMethodType`: `bank_transfer`, `ewallet`, `qris` |
| `account_number` | `$table->string('account_number', 100)->nullable()` | Ya | `null` | Nomor rekening/akun (nullable khusus `qris`) |
| `account_holder` | `$table->string('account_holder', 120)->nullable()` | Ya | `null` | Nama pemilik rekening/merchant |
| `qr_code_path` | `$table->string('qr_code_path')->nullable()` | Ya | `null` | Path gambar QR di disk `public` (wajib untuk `qris`) |
| `instructions` | `$table->text('instructions')->nullable()` | Ya | `null` | Panduan singkat transfer bagi pembeli |
| `is_active` | `$table->boolean('is_active')->index()` | Tidak | `true` | Hanya metode aktif yang tampil saat checkout |
| `sort_order` | `$table->unsignedSmallInteger('sort_order')` | Tidak | `0` | Urutan tampil di halaman pembayaran |
| `created_at` / `updated_at` | `$table->timestamps()` | Ya | `null` | Timestamp standar |

### 3.9 `bookings`
Header pesanan tiket beserta siklus hidup pembayaran manual, timer hold, dan audit verifikasi Admin.

| Kolom | Tipe Laravel Blueprint | Nullable | Default | Keterangan & Constraint |
|---|---|---|---|---|
| `id` | `$table->id()` | Tidak | Auto | Primary Key |
| `booking_code` | `$table->string('booking_code', 32)->unique()` | Tidak | — | Kode unik transaksi, mis. `CT-20261207-X7K9` |
| `eticket_code` | `$table->string('eticket_code', 32)->nullable()->unique()` | Ya | `null` | Kode E-Ticket terbit saat status `confirmed`, mis. `ETK-20261207-99A4` |
| `user_id` | `$table->foreignId('user_id')->constrained()->restrictOnDelete()` | Tidak | — | FK → `users.id` (pembeli) |
| `showtime_id` | `$table->foreignId('showtime_id')->constrained()->restrictOnDelete()` | Tidak | — | FK → `showtimes.id` |
| `seat_count` | `$table->unsignedTinyInteger('seat_count')` | Tidak | — | Jumlah kursi dalam pesanan (1..6) |
| `total_amount` | `$table->unsignedBigInteger('total_amount')` | Tidak | — | Snapshot total harga seluruh kursi |
| `currency` | `$table->string('currency', 3)` | Tidak | `'IDR'` | Kode mata uang saat transaksi (`IDR` / `USD`) |
| `status` | `$table->string('status', 32)->index()` | Tidak | `'pending_payment'` | Enum `BookingStatus` |
| `expires_at` | `$table->timestamp('expires_at')->nullable()` | Ya | `null` | Batas hold 15 menit (`created_at + 15m`); diabaikan saat status `waiting_verification` |
| `submitted_at` | `$table->timestamp('submitted_at')->nullable()` | Ya | `null` | Waktu pembeli mengunggah bukti bayar (untuk urutan FIFO Admin) |
| `verified_by` | `$table->foreignId('verified_by')->nullable()->constrained('users')->nullOnDelete()` | Ya | `null` | FK → `users.id` (Admin pemverifikasi) |
| `verified_at` | `$table->timestamp('verified_at')->nullable()` | Ya | `null` | Timestamp keputusan Approve/Reject |
| `rejection_reason` | `$table->text('rejection_reason')->nullable()` | Ya | `null` | Alasan wajib saat `rejected` |
| `cancelled_at` | `$table->timestamp('cancelled_at')->nullable()` | Ya | `null` | Timestamp pembatalan manual |
| `created_at` / `updated_at` | `$table->timestamps()` | Ya | `null` | Timestamp standar |

**Indeks:**
- `INDEX (status, expires_at)` — dipakai langsung oleh scheduler `bookings:expire-pending` setiap menit.
- `INDEX (status, submitted_at)` — dipakai oleh antrean verifikasi FIFO Admin (`waiting_verification` paling awal di atas).
- `INDEX (user_id, status, created_at)` — dipakai oleh halaman `Tickets` pembeli.

### 3.10 `booking_seats` (Mekanisme Anti Double-Booking & Re-bookability)
Tabel penghubung kursi yang dipesan sekaligus **sumber kebenaran kunci kursi per showtime**.

| Kolom | Tipe Laravel Blueprint | Nullable | Default | Keterangan & Constraint |
|---|---|---|---|---|
| `id` | `$table->id()` | Tidak | Auto | Primary Key |
| `booking_id` | `$table->foreignId('booking_id')->constrained()->cascadeOnDelete()` | Tidak | — | FK → `bookings.id` |
| `showtime_id` | `$table->foreignId('showtime_id')->constrained()->restrictOnDelete()` | Tidak | — | FK → `showtimes.id` (didenormalisasi untuk unique index DB) |
| `seat_id` | `$table->foreignId('seat_id')->constrained()->restrictOnDelete()` | Tidak | — | FK → `seats.id` |
| `seat_code` | `$table->string('seat_code', 16)` | Tidak | — | Snapshot kode kursi, mis. `'R8-S5'` |
| `seat_type` | `$table->string('seat_type', 16)` | Tidak | — | Snapshot `'regular'` \| `'vip'` |
| `unit_price` | `$table->unsignedBigInteger('unit_price')` | Tidak | — | Snapshot harga satuan saat checkout |
| `lock_status` | `$table->string('lock_status', 20)` | Tidak | `'reserved'` | Enum `SeatLockStatus`: `reserved`, `buyout`, `released` |
| `is_active` | `$table->unsignedTinyInteger('is_active')->nullable()` | Ya | `1` | `1` saat terkunci (`reserved`/`buyout`), **`NULL`** saat dilepas (`released`) |
| `created_at` / `updated_at` | `$table->timestamps()` | Ya | `null` | Timestamp standar |

**Indeks & Constraint Kritis:**
- **`UNIQUE (showtime_id, seat_id, is_active)`** — diberi nama eksplisit `booking_seats_active_lock_unique`.
- `INDEX (showtime_id, is_active)` — mempercepat render `SeatMap` satu showtime.

#### Penjelasan Eksplisit: Bagaimana Kursi Dibatalkan/Kedaluwarsa/Ditolak Bisa Dipesan Ulang?
Standar SQL pada **SQLite, MySQL, dan PostgreSQL** menganggap nilai `NULL` tidak pernah sama dengan `NULL` lain di dalam indeks `UNIQUE` (*NULLs are distinct*). Mekanismenya bekerja sebagai berikut:
1. **Saat Checkout (`pending_payment`):** Aplikasi menyisipkan baris `(showtime_id: 10, seat_id: 131, lock_status: 'reserved', is_active: 1)`.
   - Jika dua request paralel mencoba menyisipkan `(10, 131, 1)` pada saat bersamaan, transaksi kedua akan langsung gagal dengan *database unique constraint violation* (`SQLSTATE 23000`) — menjamin **zero double-booking** bahkan jika layer aplikasi kecolongan.
2. **Saat Admin Approve (`confirmed`):** Aplikasi mengubah `lock_status = 'buyout'`, sementara `is_active` **tetap `1`**. Kursi terkunci permanen untuk showtime `10`.
3. **Saat Kedaluwarsa / Ditolak / Dibatalkan (`expired` / `rejected` / `cancelled`):** Dalam transaksi yang sama dengan pembaruan `bookings.status`, aplikasi mengeksekusi:
   ```sql
   UPDATE booking_seats
   SET lock_status = 'released', is_active = NULL, updated_at = ?
   WHERE booking_id = ?;
   ```
4. **Saat Pembeli Lain Memesan Ulang Kursi yang Sama:** Baris lama `(showtime_id: 10, seat_id: 131, is_active: NULL)` tetap tersimpan utuh sebagai jejak audit histori pesanan yang gagal/kedaluwarsa, sedangkan pesanan baru dapat menyisipkan `(showtime_id: 10, seat_id: 131, is_active: 1)` tanpa menabrak `booking_seats_active_lock_unique`!
   - Bahkan jika kursi yang sama gagal dibayar 3 kali berturut-turut, akan ada 3 baris ber-`is_active = NULL` yang sah berdampingan dengan maksimal 1 baris ber-`is_active = 1`.

### 3.11 `payments`
Menyimpan rekaman bukti pembayaran manual yang diunggah pembeli beserta hasil review Admin.

| Kolom | Tipe Laravel Blueprint | Nullable | Default | Keterangan & Constraint |
|---|---|---|---|---|
| `id` | `$table->id()` | Tidak | Auto | Primary Key |
| `booking_id` | `$table->foreignId('booking_id')->constrained()->cascadeOnDelete()` | Tidak | — | FK → `bookings.id` |
| `payment_method_id` | `$table->foreignId('payment_method_id')->constrained()->restrictOnDelete()` | Tidak | — | FK → `payment_methods.id` |
| `payment_method_snapshot` | `$table->json('payment_method_snapshot')` | Tidak | — | Snapshot `{name, type, account_number, account_holder}` saat unggah |
| `amount` | `$table->unsignedBigInteger('amount')` | Tidak | — | Nominal tagihan yang dikonfirmasi pembeli |
| `proof_path` | `$table->string('proof_path')` | Tidak | — | Path relatif di disk **`local` (private)** |
| `proof_mime` | `$table->string('proof_mime', 100)` | Tidak | — | MIME aktual (mis. `image/jpeg`, `application/pdf`) |
| `proof_size` | `$table->unsignedBigInteger('proof_size')` | Tidak | — | Ukuran file dalam bytes |
| `sender_name` | `$table->string('sender_name', 120)->nullable()` | Ya | `null` | Nama pengirim rekening/e-wallet opsional |
| `customer_note` | `$table->text('customer_note')->nullable()` | Ya | `null` | Catatan tambahan dari pembeli |
| `status` | `$table->string('status', 20)->index()` | Tidak | `'pending'` | Enum `PaymentVerificationStatus`: `pending`, `approved`, `rejected` |
| `admin_note` | `$table->text('admin_note')->nullable()` | Ya | `null` | Catatan internal/alasan review Admin |
| `uploaded_at` | `$table->timestamp('uploaded_at')` | Tidak | — | Waktu file bukti diterima server |
| `reviewed_by` | `$table->foreignId('reviewed_by')->nullable()->constrained('users')->nullOnDelete()` | Ya | `null` | FK → `users.id` (Admin) |
| `reviewed_at` | `$table->timestamp('reviewed_at')->nullable()` | Ya | `null` | Waktu keputusan verifikasi |
| `created_at` / `updated_at` | `$table->timestamps()` | Ya | `null` | Timestamp standar |

**Indeks:** `INDEX (booking_id, status)`

---

## 4. Daftar PHP Enum & Matriks Transisi Status

Semua Enum diletakkan di `app/Enums/` dengan key **TitleCase** sesuai konvensi proyek (`AGENTS.md`) dan *backed string value* `snake_case`:

| Enum Class | Kasus (Key → Value) | Dipakai di Kolom |
|---|---|---|
| `UserRole` | `Customer` → `'customer'`, `Admin` → `'admin'` | `users.role` |
| `MovieSource` | `KinoCheck` → `'kinocheck'`, `Manual` → `'manual'` | `movies.source` |
| `MovieStatus` | `Draft` → `'draft'`, `NowPlaying` → `'now_playing'`, `ComingSoon` → `'coming_soon'`, `Archived` → `'archived'` | `movies.status` |
| `SeatSide` | `Left` → `'left'`, `Right` → `'right'` | `seats.side` |
| `SeatType` | `Regular` → `'regular'`, `Vip` → `'vip'` | `seats.seat_type`, `booking_seats.seat_type` |
| `ShowtimeStatus` | `Active` → `'active'`, `Cancelled` → `'cancelled'` | `showtimes.status` |
| `PaymentMethodType` | `BankTransfer` → `'bank_transfer'`, `EWallet` → `'ewallet'`, `Qris` → `'qris'` | `payment_methods.type` |
| `BookingStatus` | `PendingPayment` → `'pending_payment'`, `WaitingVerification` → `'waiting_verification'`, `Confirmed` → `'confirmed'`, `Rejected` → `'rejected'`, `Expired` → `'expired'`, `Cancelled` → `'cancelled'` | `bookings.status` |
| `SeatLockStatus` | `Reserved` → `'reserved'`, `Buyout` → `'buyout'`, `Released` → `'released'` | `booking_seats.lock_status` |
| `PaymentVerificationStatus` | `Pending` → `'pending'`, `Approved` → `'approved'`, `Rejected` → `'rejected'` | `payments.status` |

### Matriks Transisi `BookingStatus` yang Diizinkan
| Status Awal | Status Tujuan | Aktor / Pemicu | Efek ke `booking_seats` |
|---|---|---|---|
| *(Baru)* | `pending_payment` | Pembeli (Checkout) | `INSERT lock_status = 'reserved', is_active = 1` |
| `pending_payment` | `waiting_verification` | Pembeli (Upload bukti `≤ expires_at`) | Tetap `'reserved'`, `is_active = 1` (**Timer STOP**) |
| `pending_payment` | `expired` | Scheduler (`expires_at < now()`) | `UPDATE lock_status = 'released', is_active = NULL` |
| `pending_payment` | `cancelled` | Pembeli / Admin | `UPDATE lock_status = 'released', is_active = NULL` |
| `waiting_verification` | `confirmed` | Admin (Approve) | `UPDATE lock_status = 'buyout', is_active = 1` |
| `waiting_verification` | `rejected` | Admin (Reject + alasan) | `UPDATE lock_status = 'released', is_active = NULL` |

> Semua status akhir (`confirmed`, `rejected`, `expired`, `cancelled`) bersifat **terminal** pada MVP: tidak ada transisi balik agar riwayat audit dan integritas pelepasan kursi tetap deterministik.

---

## 5. Pola Query Utama & Strategi Indeks (Bebas N+1)

### 5.1 Query Peta Kursi Satu Showtime (`SeatMapBuilder`)
Hanya membutuhkan **2 query konstan** (tanpa N+1, tidak bergantung jumlah booking historis):
1. Ambil template kursi studio berurut:
   `Seat::where('studio_id', $showtime->studio_id)->orderBy('row_order')->orderBy('display_order')->get()` → memakai `INDEX (studio_id, row_order, display_order)`.
2. Ambil status kursi terkunci saat ini sebagai map `[seat_id => lock_status]`:
   `BookingSeat::where('showtime_id', $showtime->id)->where('is_active', 1)->pluck('lock_status', 'seat_id')` → memakai `UNIQUE (showtime_id, seat_id, is_active)` / `INDEX (showtime_id, is_active)`.

### 5.2 Query Validasi Jadwal Anti-Overlap (Admin `StoreShowtimeRequest`)
Mengecek bentrok pada `studio_id` yang sama (`newStart < existing.ends_at AND newEnd > existing.starts_at`):
```php
Showtime::query()
    ->where('studio_id', $studioId)
    ->where('status', ShowtimeStatus::Active)
    ->when($ignoreShowtimeId, fn ($q) => $q->whereKeyNot($ignoreShowtimeId))
    ->where('starts_at', '<', $newEndsAt)
    ->where('ends_at', '>', $newStartsAt)
    ->exists();
```
Memakai `INDEX (studio_id, status, starts_at, ends_at)`.

### 5.3 Query Scheduler Kedaluwarsa (`ExpirePendingBookingsCommand`)
```php
Booking::query()
    ->where('status', BookingStatus::PendingPayment)
    ->where('expires_at', '<', now())
    ->orderBy('id')
    ->chunkById(100, function ($bookings) { ... });
```
Memakai `INDEX (status, expires_at)`. Tiap booking diproses di dalam `DB::transaction` dengan `lockForUpdate()` dan re-check `status === PendingPayment`.

### 5.4 Query Antrean Verifikasi Admin (FIFO)
```php
Booking::query()
    ->with(['user:id,name,email', 'showtime.movie:id,title', 'showtime.studio.cinema:id,name', 'seats:id,booking_id,seat_code', 'latestPayment.paymentMethod:id,name,type'])
    ->where('status', BookingStatus::WaitingVerification)
    ->orderBy('submitted_at')
    ->paginate(20);
```
Memakai `INDEX (status, submitted_at)` dengan *eager loading* selektif kolom sehingga bebas N+1.

### 5.5 Query Halaman `Tickets` Pembeli
```php
Booking::query()
    ->where('user_id', $user->id)
    ->with(['showtime.movie:id,title,poster_path,duration_minutes', 'showtime.studio.cinema:id,name,city', 'seats:id,booking_id,seat_code,seat_type', 'latestPayment'])
    ->latest('created_at')
    ->paginate(15);
```
Memakai `INDEX (user_id, status, created_at)`.

---

## 6. Urutan Migrasi Laravel 13 & Rencana Seeder Awal

### 6.1 Urutan File Migrasi (Aman Secara Dependency Foreign Key)
Urutan kronologis berikut memastikan tidak ada tabel yang mereferensikan FK sebelum tabel induknya terbentuk:

1. `0001_01_01_000000_create_users_table.php` *(sudah ada — bawaan Laravel)*
2. `0001_01_01_000001_create_cache_table.php` *(sudah ada — bawaan Laravel)*
3. `0001_01_01_000002_create_jobs_table.php` *(sudah ada — bawaan Laravel)*
4. `2026_12_07_000001_add_profile_fields_to_users_table.php` — menambah `role`, `phone`, `avatar_path` pada `users`.
5. `2026_12_07_000002_create_cinemas_table.php` — membuat `cinemas`.
6. `2026_12_07_000003_add_default_cinema_to_users_table.php` — menambah `default_cinema_id` FK → `cinemas.id` (`nullOnDelete`).
7. `2026_12_07_000004_create_studios_table.php` — membuat `studios` FK → `cinemas.id`.
8. `2026_12_07_000005_create_seats_table.php` — membuat `seats` FK → `studios.id`.
9. `2026_12_07_000006_create_movies_table.php` — membuat `movies` FK → `users.id` (`created_by`).
10. `2026_12_07_000007_create_movie_casts_table.php` — membuat `movie_casts` FK → `movies.id`.
11. `2026_12_07_000008_create_showtimes_table.php` — membuat `showtimes` FK → `movies.id`, `studios.id`.
12. `2026_12_07_000009_create_payment_methods_table.php` — membuat `payment_methods`.
13. `2026_12_07_000010_create_bookings_table.php` — membuat `bookings` FK → `users.id` (`user_id`, `verified_by`), `showtimes.id`.
14. `2026_12_07_000011_create_booking_seats_table.php` — membuat `booking_seats` FK → `bookings.id`, `showtimes.id`, `seats.id` + `UNIQUE(showtime_id, seat_id, is_active)`.
15. `2026_12_07_000012_create_payments_table.php` — membuat `payments` FK → `bookings.id`, `payment_methods.id`, `users.id` (`reviewed_by`).

> **Catatan `down()`:** Pastikan metode `down()` menghapus dalam urutan terbalik atau memanggil `dropConstrainedForeignId()` pada migrasi `add_default_cinema_to_users_table` agar `migrate:rollback` & `migrate:fresh` berjalan mulus di SQLite maupun MySQL/PostgreSQL.

### 6.2 Daftar Seeder Awal (`database/seeders/`)
1. **`UserSeeder`:**
   - Akun Admin default (`admin@cinematicket.test`, role `admin`).
   - Akun Pembeli demo (`customer@cinematicket.test`, role `customer`).
2. **`CinemaAndStudioSeeder`:**
   - Lokasi `Prospect Mall` (mengacu referensi `DESIGN.md`) + `Grand Indonesia`.
   - `Studio 1` (`r1_seats_per_side = 8`, `R2–R7` `9+9`, `VIP` `4+4` → `132` kursi) & `Studio 2` (`9+9` penuh pada `R1–R7` + `VIP` `4+4` → `134` kursi), langsung memanggil `GenerateStudioSeatsAction` sehingga seluruh `seats` (`R1-S1` s.d. `R8-S8`) siap pakai.
3. **`PaymentMethodSeeder`:**
   - Contoh metode aktif siap uji: `Bank BCA` (`bank_transfer`), `GoPay` (`ewallet`), dan `QRIS Cinema` (`qris` dengan placeholder gambar QR di disk `public`).
4. **`MovieAndShowtimeSeeder`** *(khusus environment lokal/demo via `DatabaseSeeder`)*:
   - Contoh film *Now Playing* lengkap (judul, genre, sinopsis, durasi `122` menit, `trailer_youtube_id`, `movie_casts`) serta beberapa `showtimes` untuk 7–9 hari ke depan agar layar `BookingHome` langsung dapat diuji secara visual sesuai `DESIGN.md`.
