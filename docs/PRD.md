# Product Requirements Document (PRD) — Cinema Ticket

**Versi Dokumen:** 1.0  
**Tanggal:** 7 Desember 2026  
**Proyek:** `cinema-ticket`  
**Stack Teknologi:** Laravel 13 (PHP 8.3+/8.5), Inertia.js v3 + React 19, Tailwind CSS v4, Laravel Wayfinder, Pest 5  
**Acuan Desain:** [`DESIGN.md`](../DESIGN.md) & [`docs/ui-principt-reference.png`](./ui-principt-reference.png)  

---

## 1. Ringkasan Produk, Tujuan, & Non-Goals

### 1.1 Ringkasan Produk
**Cinema Ticket** adalah aplikasi web pemesanan tiket bioskop yang mengutamakan kesederhanaan antarmuka (*clean Soft UI*) dan kejelasan alur kerja (*end-to-end workflow*) dari pemilihan kursi hingga penerbitan e-ticket. Aplikasi ini memisahkan pengalaman **Pembeli (User)**—yang terpusat pada layar pemesanan 3 kolom sesuai `DESIGN.md`—dan pengalaman **Admin**—yang mengelola katalog film, lokasi/studio, jadwal tayang, metode pembayaran manual, serta verifikasi bukti transfer.

Untuk mempercepat pengisian katalog film di sisi Admin tanpa mengorbankan kelengkapan tampilan pembeli, sistem menyediakan integrasi **KinoCheck API** (`https://api.kinocheck.com/`) sebagai jalur *default* yang disarankan untuk menarik metadata film dan trailer YouTube, dilengkapi input lokal untuk atribut yang tidak tersedia di KinoCheck (sinopsis, durasi, poster vertikal, daftar pemeran) serta opsi input manual penuh. Di sisi pembayaran, MVP menggunakan **pembayaran manual** (transfer rekening bank, e-wallet, dan/atau QR Code/QRIS) dengan mekanisme penguncian kursi sementara (*seat hold*) dan verifikasi oleh Admin.

### 1.2 Tujuan Utama
1. **Alur Pemesanan Jelas & Cepat:** Pembeli dapat memilih film, lokasi, tanggal, jam tayang, dan kursi (`R1–R7` & `VIP`) dalam satu kanvas 3 kolom yang intuitif, lalu menyelesaikan checkout hingga menerima e-ticket.
2. **Bebas Bentrok Kursi Ganda (*Zero Double-Booking*):** Kursi yang sedang dalam proses checkout dikunci sementara (`RESERVED`) selama batas waktu tertentu hingga pembeli mengunggah bukti bayar dan Admin memverifikasi menjadi `BUYOUT` (atau dilepas kembali ke `AVAILABLE` jika ditolak/kedaluwarsa).
3. **Operasional Admin Praktis:** Admin dapat menambah film dengan cepat lewat pencarian KinoCheck API (tanpa membuat halaman pembeli bergantung pada API eksternal) serta memverifikasi pembayaran manual secara akurat.
4. **Kesesuaian Visual 100% dengan `DESIGN.md`:** Seluruh antarmuka pembeli mempertahankan gaya visual *Soft UI* (kanvas netral, aksen merah `#E8402F` dan biru `#6DBFE6`, radius besar, tipografi *two-tone*, dan 4 status kursi).

### 1.3 Non-Goals (Di Luar Ruang Lingkup MVP)
Untuk menjaga aplikasi tetap sederhana, fokus, dan mudah dirawat, hal-hal berikut **tidak** termasuk dalam rilis MVP:
- Integrasi *payment gateway* otomatis (Midtrans, Xendit, Stripe, kartu kredit/debit instan).
- Penjualan makanan & minuman (*F&B / concessions*) atau *merchandise*.
- Sistem poin loyalitas, kode promo/voucher diskon, atau *membership tier*.
- *Dynamic pricing* otomatis berbasis okupansi/hari libur (harga cukup ditetapkan per jadwal tayang: harga Reguler & harga VIP).
- Perangkat keras *POS kasir offline* atau aplikasi *mobile native* pemindai barcode khusus petugas studio (e-ticket cukup diverifikasi via kode booking/halaman web).
- Pemanggilan KinoCheck API secara langsung dari browser atau halaman pembeli (seluruh data film pembeli bersumber dari database lokal).

---

## 2. Persona & Matriks Hak Akses

### 2.1 Definisi Peran
1. **Guest (Pengunjung Belum Login):** Dapat melihat katalog film, jadwal tayang, lokasi bioskop, dan peta kursi secara *read-only*, namun **wajib login/registrasi** untuk Checkout, mengunggah bukti pembayaran, dan melihat menu *Tickets* / *Settings*.
2. **Customer (`role = 'customer'`):** Pelanggan terdaftar. Dapat menelusuri film, menonton trailer, memilih kursi, melakukan checkout, melihat instruksi pembayaran manual, mengunggah bukti bayar, memantau status verifikasi, dan mengakses e-ticket.
3. **Admin (`role = 'admin'`):** Operator/pengelola sistem dengan hak akses ke **Area Admin** untuk mengelola film (KinoCheck API / manual), lokasi/studio, jadwal tayang, metode pembayaran manual, serta verifikasi pembayaran.

### 2.2 Matriks Hak Akses (RBAC)

| Modul / Fitur | Guest | Customer | Admin |
|---|---|---|---|
| Jelajahi film, lokasi, tanggal, jam tayang, trailer, & peta kursi (*read-only*) | Ya | Ya | Ya |
| Registrasi & Login akun | Ya | Ya (sudah masuk) | Ya (sudah masuk) |
| Pilih kursi & klik Checkout (buat pesanan + hold `RESERVED`) | Tidak (diarahkan login) | Ya | Ya (opsional/testing) |
| Lihat daftar metode pembayaran manual aktif & unggah bukti transfer | Tidak | Ya (hanya pesanan milik sendiri) | Tidak (lihat di antrean verifikasi) |
| Lihat status pesanan, alasan penolakan, & E-Ticket (menu *Tickets*) | Tidak | Ya (hanya milik sendiri) | Ya (ringkasan semua pesanan) |
| Ubah profil & pengaturan akun (menu *Settings* / *Profile*) | Tidak | Ya | Ya |
| Akses **Area Admin** (Dashboard, Film, Studio, Jadwal, Bayar, Verifikasi) | Tidak (`403` / redirect) | Tidak (`403` / redirect) | Ya |
| Cari & impor metadata film dari KinoCheck API / input film manual | Tidak | Tidak | Ya |
| Kelola Lokasi Bioskop, Studio, Jadwal Tayang, & Harga Reguler/VIP | Tidak | Tidak | Ya |
| Kelola Rekening Bank, E-Wallet, & Gambar QR Code (QRIS) | Tidak | Tidak | Ya |
| Setujui (*Approve* → `BUYOUT`) atau Tolak (*Reject* → `AVAILABLE`) pembayaran | Tidak | Tidak | Ya |

---

## 3. Pemetaan Layar & Komponen terhadap `DESIGN.md`

### 3.1 Struktur Kanvas Utama Pembeli (Layout 3 Kolom)
Spesifikasi token visual (warna, tipografi, radius, shadow, ukuran komponen, responsivitas) mengacu tunggal pada [`DESIGN.md`](../DESIGN.md) dan [`docs/ui-principt-reference.png`](./ui-principt-reference.png). Pemetaan fungsional per zona:

| Zona | Komponen `DESIGN.md` | Pemetaan Fungsional |
|---|---|---|
| **Sidebar** | `Sidebar`, Logo `"M"`, `NavButton`, kartu profil | Navigasi: **Tickets**, **Search**, **Movies/Reel**, **Settings**, **Location** (ubin biru), dan **Profile** (`···` + avatar). |
| **Main** | `Header`, `DatePicker`, `ScreenGraphic`, `SeatMap`, `SeatLegend` | Atas: jam & lokasi (`19:45, Prospect Mall`), tanggal hari ini, 9 *DateChip*, pemilih jam tayang. Tengah: layar trapesium, peta kursi `R1–R7` & `VIP`, legenda **Seats Info**. |
| **Detail Panel** | `MovieHero`, `DurationBadge`, `IconButton` (Play), `CastList`, `CheckoutBar` | Poster vertikal *fade*, badge durasi (`122 min`), judul + tombol Play trailer YouTube, genre, sinopsis (4 baris, dapat diperluas), *Full Cast*, dan CTA merah `Total Checkout` (`DD.MM.YY / KodeKursi` + total harga). |

### 3.2 Spesifikasi Peta Kursi (`R1–R7` & `VIP`)
Penyelarasan antara `DESIGN.md` dan referensi visual:
- **Baris Reguler (`R1`–`R7`):** Dua blok (kiri & kanan) dipisahkan lorong tengah, label `R1`…`R7` di kedua tepi, dan *walkway* horizontal lebih lebar antara `R2` dan `R3`. `R1` dapat dikonfigurasi studio sebagai **8+8 (inset)** atau **9+9**, sedangkan `R2`–`R7` selalu **9+9** (total reguler `124` atau `126` kursi).
- **Baris VIP (`VIP` / `R8`):** **4+4 kursi lebar** (8 kursi, harga VIP tersendiri). Format kode konsisten di checkout/e-ticket: `R1-S1`..`R7-S18` untuk reguler dan `R8-S1`..`R8-S8` untuk VIP.
- **4 Status Kursi:** `AVAILABLE` (`#E8E9EC`, interaktif), `RESERVED` (`#555A5F`, hold aktif menunggu bayar/verifikasi, non-interaktif + penanda non-warna), `BUYOUT` (`#6DBFE6`, lunas, non-interaktif), `SELECTED` (`#E8402F`, pilihan sesi lokal sebelum checkout).

### 3.3 Pemetaan Menu Navigasi Sidebar

| Ikon / Posisi Sidebar | Label / Fungsi | Tujuan Layar & Perilaku |
|---|---|---|
| **Logo Shield "M"** (Atas) | Beranda Aplikasi | Mengembalikan pengguna ke layar pemesanan tiket utama (*default active movie & showtime*). |
| **1. Tickets** (Ikon Tiket, aktif merah) | Pemesanan & Tiket Saya | Menampilkan layar pemesanan 3 kolom (`SeatMap` + `MovieHero` + `CheckoutBar`). Menyediakan *switcher* / tab ringkas di bagian atas atau sub-halaman **"Tiket Saya"** untuk melihat daftar pesanan aktif, status pembayaran, tombol unggah bukti bayar, serta E-Ticket yang sudah terbit. |
| **2. Search** (Ikon Kaca Pembesar) | Pencarian Film & Jadwal | Membuka tampilan/overlay pencarian instan di kolom Main untuk mencari film lokal berdasarkan judul, genre, nama pemeran (*cast*), atau lokasi bioskop. Memilih hasil langsung memuat film & jadwalnya ke layar pemesanan 3 kolom. |
| **3. Movies / Reel** (Ikon Rol Film) | Katalog Film Lokal | Menampilkan daftar film *Now Playing* dan *Coming Soon* dari database lokal dalam kartu bersih bergaya *Soft UI* (poster vertikal, durasi, genre, tombol putar trailer, dan tombol "Pesan Tiket"). |
| **4. Settings** (Ikon Gerigi) | Pengaturan & Pintu Admin | Pengaturan akun pengguna (nama, email, kata sandi, preferensi lokasi default). Bagi akun ber-role **Admin**, halaman ini (serta pintasan di kartu Profile) menampilkan tombol **"Buka Panel Admin"** untuk masuk ke Area Admin. |
| **5. Location** (Ubin Biru `#6DBFE6`) | Pemilih Lokasi Bioskop | Membuka pemilih cabang bioskop / lokasi aktif (mis. *Prospect Mall*, *Grand Indonesia*, dll.). Mengganti lokasi otomatis memperbarui daftar film, jadwal tayang, studio, dan peta kursi di kolom Main. |
| **6. Profile** (Kartu Bawah `···` + Avatar) | Akun & Sesi Pengguna | Jika Guest: tombol Login / Daftar. Jika terautentikasi: menampilkan info akun, pintasan ke Riwayat Pesanan / E-Ticket, tautan **Panel Admin** (khusus Admin), dan tombol Logout. |

### 3.4 Pemetaan Area Admin (Backoffice Dashboard)
Area Admin mempertahankan palet netral (`#EEF0F3` / `#FFFFFF` / `#F8F8F9`), radius besar (`12px–28px`), tipografi *two-tone*, dan aturan aksen (`#E8402F` untuk CTA utama, `#6DBFE6`/`#3FA9D8` untuk status aktif/info). Memiliki navigasi sidebar/header Admin tersendiri dengan 6 menu utama:
1. **Ringkasan (Dashboard):** Jumlah pesanan menunggu verifikasi (badge merah jika > 0), total tiket `BUYOUT` hari ini, pendapatan terkonfirmasi, dan daftar film aktif.
2. **Manajemen Film (*Movies*):** Daftar film lokal + tombol **"Tambah Film"** dengan alur *default* pencarian **KinoCheck API** dan tab **Input Manual**.
3. **Lokasi & Studio (*Locations & Studios*):** Daftar cabang bioskop dan studio (masing-masing mewarisi template layout kursi `R1–R7` & `VIP`).
4. **Jadwal Tayang (*Showtimes*):** Kalender/tabel penjadwalan film ke studio pada tanggal & jam tertentu beserta harga kursi Reguler dan harga kursi VIP.
5. **Metode Pembayaran (*Payment Methods*):** Pengelolaan rekening bank, akun e-wallet, dan upload gambar QR Code (QRIS) dengan status aktif/nonaktif.
6. **Verifikasi Pembayaran (*Payment Verifications*):** Antrean pesanan berstatus `waiting_verification` (dan tab riwayat `confirmed` / `rejected` / `expired`), lengkap dengan pratinjau bukti transfer, rincian kursi, nominal, serta aksi **Setujui** dan **Tolak (dengan alasan)**.

---

## 4. Alur Kerja (*User Journey* & *Admin Workflow*) serta *Edge Cases*

### 4.1 Alur Admin: Menambah & Mengelola Film (KinoCheck API Default + Manual)

1. Admin membuka **Area Admin → Manajemen Film → Tambah Film**.
2. **Jalur Default (Cari & Tarik dari KinoCheck API):**
   - Antarmuka menampilkan kolom pencarian/pemilih sumber KinoCheck (`https://api.kinocheck.com/`):
     - Pencarian berdasarkan **TMDB ID**, **IMDb ID**, atau **KinoCheck ID** (memanggil `GET /movies?tmdb_id=...&language=en` atau `?imdb_id=...` atau `?id=...`).
     - Penjelajahan daftar **Trending** (`GET /trailers/trending`) atau **Latest** (`GET /trailers/latest`) serta filter `genres` / `page` / `limit` (`GET /trailers`) untuk memilih film yang sedang tren.
   - Ketika Admin memilih satu film dari hasil KinoCheck, sistem melakukan **auto-fill** pada form film lokal:
     - `title` (Judul film)
     - `release_date` / `release_year` (Tanggal/tahun rilis)
     - `genres` (Daftar genre)
     - `youtube_video_id` (ID video trailer YouTube untuk tombol Play merah)
     - `trailer_thumbnail_url` (Thumbnail 16:9 dari `youtube_thumbnail`)
     - `kinocheck_id`, `tmdb_id`, `imdb_id` (ID referensi eksternal)
   - Sistem memberi penanda visual bahwa **4 atribut lokal** tidak disediakan oleh KinoCheck API dan harus dilengkapi Admin sebelum dipublikasikan ke status *Now Playing*:
     1. **Sinopsis (`synopsis`)** — teks ringkasan cerita.
     2. **Durasi (`duration_minutes`)** — angka menit (contoh: `122` → tampil sebagai `122 min` di `DurationBadge`).
     3. **Poster Vertikal (`poster`)** — upload file gambar lokal (atau URL gambar terverifikasi) dengan rasio vertikal sesuai `MovieHero`.
     4. **Daftar Pemeran (`Full Cast`)** — daftar aktor/aktris (nama + upload/URL foto avatar bulat).
3. **Jalur Alternatif (Input Manual Penuh):**
   - Admin dapat mengklik opsi **"Input Manual Tanpa KinoCheck"** kapan saja (atau saat API gagal), lalu mengisi seluruh field film (judul, genre, tahun rilis, durasi, sinopsis, poster vertikal, link/ID YouTube trailer opsional, daftar pemeran) secara mandiri.
4. **Penyimpanan & Publikasi:**
   - Admin menyimpan film sebagai `draft` atau `active` (*Now Playing* / *Coming Soon*).
   - Seluruh halaman pembeli hanya membaca dari tabel film di database lokal, bukan dari KinoCheck API.

### 4.2 Alur Admin: Setup Bioskop, Jadwal, & Pembayaran Manual
1. **Lokasi & Studio:** Admin membuat Lokasi Bioskop (contoh: *Prospect Mall*) lalu menambahkan Studio (contoh: *Studio 1*, *Studio 2*) dengan template konfigurasi kursi `R1–R7` (8+8 atau 9+9) + `VIP` (4+4).
2. **Jadwal Tayang (*Showtimes*):** Admin memilih Film aktif + Lokasi/Studio + Tanggal + Jam Tayang (contoh: `19:45`), lalu mengisi `regular_price` dan `vip_price`. Sistem memvalidasi agar tidak ada jadwal bertabrakan di studio dan jam yang sama (mempertimbangkan durasi film + jeda pembersihan).
3. **Metode Pembayaran Manual:** Admin menambahkan satu atau lebih kanal pembayaran aktif:
   - **Transfer Bank:** Nama bank (mis. BCA, Mandiri), nomor rekening, nama pemilik rekening, instruksi singkat.
   - **E-Wallet:** Nama penyedia (mis. GoPay, OVO, DANA, ShopeePay), nomor/ID akun, nama pemilik.
   - **QR Code (QRIS):** Label/nama merchant, upload gambar QR Code (PNG/JPG/WebP), dan instruksi pemindaian.
   - Admin dapat mengaktifkan/menonaktifkan metode pembayaran kapan saja tanpa menghapus riwayat transaksi lama.

### 4.3 Alur Pembeli: Pemilihan Kursi, Hold `RESERVED`, Pembayaran Manual, hingga `BUYOUT` & E-Ticket

```
[Pilih Film, Lokasi, Tanggal, Jam]
              │
              ▼
   [Pilih Kursi: SELECTED] ──► (Klik Total Checkout)
              │
     (Jika Guest → Login dulu, state kursi/jadwal diarahkan kembali)
              │
              ▼
  [Transaksi DB & Lock Kursi]
   Kursi berubah → RESERVED
   Status Pesanan → pending_payment (Timer Hold 15 Menit)
              │
              ├──────────────────────────────┐
              ▼ (Timer 15 menit habis        ▼ (Pembeli lihat Rekening /
     atau Pembeli Batalkan)            E-Wallet / QR & Upload Bukti Bayar)
              │                              │
              ▼                              ▼
   Status → expired / cancelled    Status → waiting_verification
   Kursi dilepas → AVAILABLE       (Kursi tetap RESERVED, TIMER MATI)
                                             │
                              ┌──────────────┴──────────────┐
                              ▼ (Admin Setujui)             ▼ (Admin Tolak + Alasan)
                    Status → confirmed            Status → rejected
                    Kursi → BUYOUT                Kursi dilepas → AVAILABLE
                    E-Ticket Terbit               (Alasan tampil ke Pembeli)
```

*(Rincian modul ada pada Bagian 5 Modul 6–8; arsitektur teknis ada pada [`docs/ARCHITECTURE.md`](./ARCHITECTURE.md).)*

### 4.4 Penanganan *Edge Cases* Kritis

| Skenario *Edge Case* | Perilaku yang Diwajibkan |
|---|---|
| **1. Dua pembeli memilih kursi yang sama & klik Checkout bersamaan (*Race Condition*)** | Server memproses pembuatan pesanan di dalam *database transaction* dengan penguncian baris/constraint unik kursi aktif per showtime. Pembeli pertama sukses mengunci kursi (`RESERVED`); pembeli kedua menerima notifikasi bahwa kursi baru saja diambil pengguna lain dan peta kursi diperbarui otomatis ke status terbaru. |
| **2. Pembeli membiarkan pesanan melewati batas waktu 15 menit tanpa unggah bukti** | Penjadwal latar belakang (*scheduler*) berjalan setiap menit menandai pesanan `pending_payment` dengan `expires_at < now()` menjadi `expired` dan melepaskan seluruh kursinya kembali menjadi `AVAILABLE`. |
| **3. Pembeli mengunggah bukti tepat di detik batas waktu habis** | Endpoint upload memvalidasi dalam transaksi terkunci: hanya mengizinkan upload jika status masih `pending_payment` dan `now() <= expires_at`. Jika sudah lewat waktu, upload ditolak dengan pesan kedaluwarsa yang jelas. Scheduler juga mengunci baris pesanan sebelum mengubah ke `expired` agar tidak menimpa upload yang sedang diproses. |
| **4. Pembeli sudah unggah bukti (`waiting_verification`), Admin terlambat memverifikasi hingga melewati jam awal atau lewat 15 menit** | Kursi **tidak boleh** dilepas oleh timer otomatis karena status sudah `waiting_verification`. Kursi tetap `RESERVED` hingga Admin mengeksekusi *Approve* (`BUYOUT`) atau *Reject* (`AVAILABLE`). |
| **5. Admin menolak bukti pembayaran** | Alasan penolakan wajib diisi (min. 5 karakter). Kursi segera dilepas ke `AVAILABLE`. Pembeli tidak bisa mengunggah ulang pada pesanan berstatus `rejected` (untuk mencegah penahanan kursi tak berujung), melainkan dapat membuat pesanan baru jika kursi masih tersedia. |
| **6. Dua Admin membuka antrean & memverifikasi pesanan yang sama bersamaan** | Server memvalidasi transisi status secara atomik (`WHERE status = 'waiting_verification'`). Admin pertama berhasil memproses; Admin kedua mendapat pesan bahwa pesanan tersebut sudah diproses oleh Admin lain (*idempotency guard*). |
| **7. KinoCheck API gagal, timeout, atau mencapai kuota 1.000 req/hari** | Backend menangani timeout/HTTP `429`/`5xx` dengan anggun, melakukan *caching* hasil pencarian/trending KinoCheck di server untuk menghemat kuota, menampilkan pesan informatif di UI Admin, dan langsung menyediakan tombol fallback **"Lanjutkan dengan Input Manual"** tanpa error fatal. |
| **8. Admin menonaktifkan metode pembayaran atau jadwal yang masih memiliki pesanan aktif** | Metode pembayaran nonaktif disembunyikan dari form checkout baru, namun data snapshot/referensinya tetap tampil di pesanan lama dan antrean verifikasi. Jadwal tayang yang sudah memiliki kursi `RESERVED` atau `BUYOUT` tidak dapat dihapus permanen (hanya dapat dibatalkan/dinonaktifkan dengan kebijakan penanganan pesanan aktif). |
| **9. Pembeli memilih lebih dari batas wajar kursi dalam satu transaksi** | Sistem membatasi maksimal kursi per pesanan (default **6 kursi per pesanan**, dapat dikonfigurasi) untuk mencegah penimbunan kursi (*hoarding*) oleh satu akun. |
| **10. Upload file bukti bayar atau gambar QR tidak valid / terlalu besar** | Validasi ketat di klien dan server: hanya menerima `image/jpeg`, `image/png`, `image/webp` (serta `application/pdf` khusus bukti bayar), ukuran maks. `5 MB` untuk bukti bayar dan `2 MB` untuk gambar QR/poster/cast. File bukti bayar disimpan di *private storage* dan hanya disajikan melalui rute terotorisasi (pemilik pesanan & Admin). |

---

## 5. Spesifikasi Fitur Fungsional (Per Modul)

### Modul 1: Autentikasi & Manajemen Akun (`Auth & Profile`)
- **Registrasi Pembeli:** Nama lengkap, email unik, nomor HP/WhatsApp opsional, kata sandi (min. 8 karakter) + konfirmasi. Default role: `customer`.
- **Login & Logout:** Autentikasi berbasis session Laravel standar (email + kata sandi + *remember me*). Setelah login, Admin diarahkan ke Dashboard Admin atau beranda dengan akses Panel Admin; Customer dikembalikan ke halaman pemesanan sebelumnya (termasuk mempertahankan niat jadwal/film bila datang dari klik Checkout).
- **Profil & Pengaturan (Menu *Settings* & *Profile*):** Ubah nama, email, foto avatar, lokasi bioskop default, serta ganti kata sandi.

### Modul 2: Manajemen Film & Integrasi KinoCheck API (Area Admin)
- **Daftar Film Lokal:** Menampilkan poster, judul, genre, durasi, tahun rilis, sumber data (`KinoCheck` / `Manual`), status (`Draft`, `Now Playing`, `Coming Soon`), serta aksi Edit/Hapus (jika belum terikat jadwal aktif).
- **Integrasi KinoCheck API (`https://api.kinocheck.com/`):**
  - Panggilan API **selalu dilakukan oleh backend Laravel** (menggunakan Laravel HTTP Client + cache sementara untuk daftar `/trailers/trending` & `/trailers/latest`, serta lookup `/movies?id=...` / `?tmdb_id=...` / `?imdb_id=...` dengan parameter `language=en` & `categories=Trailer`).
  - Mendukung konfigurasi opsional `KINOCHECK_API_KEY` di `.env` (jika kosong, berjalan pada mode publik ≤ 1.000 req/hari).
  - Data yang ditarik otomatis: `title`, `release_date` / tahun rilis, `genres`, `youtube_video_id`, `youtube_thumbnail`, `kinocheck_id`, `tmdb_id`, `imdb_id`.
- **Kelengkapan Data Lokal (Wajib untuk Publikasi `Now Playing`):**
  - **Sinopsis** (teks multi-baris).
  - **Durasi** (integer menit, > 0).
  - **Poster Vertikal** (upload gambar atau URL, rasio vertikal ~2:3 / ~275×280 tampil di panel detail).
  - **Daftar Pemeran (*Full Cast*):** Dinamis 1–N entri, masing-masing berisi nama aktor dan foto profil (upload/URL atau placeholder inisial jika kosong).
- **Mode Manual Penuh:** Admin dapat membuat atau mengubah film sepenuhnya tanpa menyentuh KinoCheck API.

### Modul 3: Manajemen Lokasi Bioskop & Studio (Area Admin)
- **Lokasi Bioskop (*Venues/Cinemas*):** Nama lokasi (contoh: `Prospect Mall`), kota, alamat singkat, status aktif/nonaktif.
- **Studio:** Terikat pada satu Lokasi (contoh: `Studio 1`, `Studio 2`). Setiap studio memiliki konfigurasi peta kursi sesuai `DESIGN.md`:
  - Baris reguler `R1`–`R7` (opsi jumlah kursi per sisi: `R1` 8+8 atau 9+9, `R2–R7` 9+9 dengan lorong tengah dan jarak walkway antara `R2` dan `R3`).
  - Baris `VIP` (baris ke-8 / `R8`, 4+4 kursi lebar).
  - Total kursi otomatis di-generate dari template layout studio (132 atau 134 kursi).

### Modul 4: Manajemen Jadwal Tayang (*Showtimes*) (Area Admin)
- **Atribut Jadwal:** Film, Studio (otomatis terhubung ke Lokasi), Tanggal tayang, Jam mulai (contoh: `19:45`), Jam selesai (dihitung otomatis dari jam mulai + durasi film), Harga Kursi Reguler (`regular_price`), Harga Kursi VIP (`vip_price`), Status (`active` / `cancelled`).
- **Aturan Bisnis:**
  - Tidak boleh ada dua jadwal aktif pada Studio yang sama dengan rentang waktu bertumpukan (*overlap*).
  - Hanya film berstatus `Now Playing` (memiliki sinopsis, durasi, poster vertikal) yang dapat dijadwalkan menjadi showtime aktif.
  - Format mata uang konsisten (mendukung konfigurasi mata uang aplikasi, mis. `IDR` / `Rp` atau `USD` / `$` sesuai konfigurasi proyek—disarankan `IDR` untuk transaksi bank/e-wallet/QRIS lokal atau dapat dikonfigurasi global).

### Modul 5: Layar Pemesanan Pembeli (3 Kolom `DESIGN.md`)
- **Header Main:** Menampilkan jam tayang + nama lokasi aktif (mis. `19:45, Prospect Mall`) dengan sub-label `buy tickets online`, serta tanggal hari ini di sisi kanan (`today is`). Jika pada satu tanggal ada beberapa jam tayang untuk film & lokasi tersebut, tersedia pemilih jam tayang yang ringkas tanpa merusak keseimbangan visual `Header`.
- **DatePicker:** Deretan 9 *DateChip* berurutan dengan tombol panah kiri/kanan (`<` / `>`). Chip aktif berwarna `--accent-blue` dengan teks putih dan titik indikator putih. Mengganti tanggal memperbarui daftar jam tayang & me-render ulang `SeatMap` dengan transisi fade 150ms.
- **SeatMap & Seats Info:** Menampilkan `ScreenGraphic`, peta kursi `R1–R7` & `VIP` dengan 4 status warna (`AVAILABLE`, `RESERVED`, `BUYOUT`, `SELECTED`), tooltip/label aksesibel per kursi, pembatasan maksimal 6 kursi `SELECTED` per transaksi, serta bilah legenda **Seats Info** di bagian bawah.
- **Detail Panel (Kanan):**
  - `MovieHero`: Poster vertikal dengan gradient fade ke `#FFFFFF` di tepi bawah + `DurationBadge` mengambang (`122 min`).
  - Judul film (`20px` bold) + tombol Play merah (`34×34`) yang membuka modal pemutar YouTube trailer (`youtube_video_id`; tombol nonaktif/disembunyikan dengan ramah jika film manual tidak memiliki trailer).
  - Genre (dipisahkan koma), Sinopsis (maks 4 baris terpotong `…` dengan opsi klik "Selengkapnya"), `Full Cast` (kartu scroll horizontal 56×92 dengan avatar bulat 36px & nama), dan tombol merah `Total Checkout` yang menampilkan tanggal singkat + kode kursi terpilih di kiri dan total harga di kanan.
- **Halaman Pendukung Sidebar:**
  - **Search:** Pencarian film lokal real-time/server-side + filter genre.
  - **Movies/Reel:** Grid katalog film lokal (*Now Playing* & *Coming Soon*).
  - **Location:** Pemilih cabang bioskop aktif.

### Modul 6: Checkout, Hold Kursi (`RESERVED`), & Pembayaran Manual
- **Pembuatan Pesanan:**
  - Membutuhkan user login.
  - Menyimpan snapshot harga per kursi (Reguler/VIP) saat checkout agar perubahan harga jadwal di kemudian hari tidak mengubah nominal pesanan berjalan.
  - Menghasilkan **Kode Booking** unik yang mudah dibaca (contoh: `CT-20261207-ABCD`).
  - Mengubah status kursi untuk showtime terkait menjadi `RESERVED` dengan `expires_at = created_at + 15 menit`.
- **Tampilan Instruksi Pembayaran Manual:**
  - Countdown timer real-time (tersinkronisasi dengan `expires_at` dari server).
  - Daftar metode pembayaran manual yang berstatus **Aktif** (dikelompokkan/tab atau kartu pilihan: Transfer Bank, E-Wallet, QR Code/QRIS).
  - Menampilkan detail rekening/e-wallet dengan tombol "Salin" atau gambar QR Code (dengan opsi perbesar/unduh).
- **Unggah Bukti Pembayaran:**
  - Pembeli memilih metode pembayaran yang digunakan, mengunggah file bukti bayar (`jpg`, `jpeg`, `png`, `webp`, `pdf`; maks. `5 MB`), dan opsional mengisi catatan/nama pemilik rekening pengirim.
  - Setelah unggah berhasil: status pesanan menjadi `waiting_verification`, bukti bayar tersimpan aman di private storage, dan timer kedaluwarsa tidak lagi berlaku pada pesanan ini.

### Modul 7: Antrean Verifikasi Pembayaran Manual (Area Admin)
- **Daftar Antrean:** Menampilkan pesanan berstatus `waiting_verification` secara default (diurutkan dari yang paling awal mengunggah bukti agar adil / FIFO), plus tab filter untuk status `pending_payment`, `confirmed`, `rejected`, `expired`.
- **Detail Verifikasi:** Menampilkan Kode Booking, Nama & Email Pembeli, Film, Lokasi/Studio, Tanggal & Jam Tayang, Daftar Kode Kursi, Metode Pembayaran yang dipilih pembeli, Total Nominal, Waktu Unggah, serta **pratinjau gambar/PDF bukti transfer** (dapat di-zoom).
- **Aksi Verifikasi:**
  - **Setujui (*Approve*):** Mengubah status pesanan → `confirmed`, mengubah status kursi pada showtime tersebut → `BUYOUT`, mencatat `verified_by` (ID Admin) dan `verified_at`, serta memicu penerbitan E-Ticket.
  - **Tolak (*Reject*):** Membuka input wajib **Alasan Penolakan**. Mengubah status pesanan → `rejected`, mencatat `rejection_reason`, `verified_by`, dan `verified_at`, serta melepaskan seluruh kursi pesanan kembali menjadi `AVAILABLE`.

### Modul 8: E-Ticket & Riwayat Pesanan (Menu *Tickets*)
- **Daftar Pesanan Pembeli:** Terbagi jelas antara:
  - **Tiket Aktif / E-Ticket (`confirmed`):** Menampilkan kartu E-Ticket bergaya *Soft UI* berisi Kode Booking unik, QR Code lokal / kode verifikasi booking, judul film, poster mini, lokasi & studio, tanggal & jam tayang, nomor kursi (mis. `R8-S5`), status `LUNAS / BUYOUT`, dan tombol cetak/simpan.
  - **Menunggu Pembayaran / Verifikasi (`pending_payment` & `waiting_verification`):** Menampilkan sisa waktu (jika `pending_payment`) + tautan cepat kembali ke halaman bayar/unggah bukti, atau badge biru/netral `Menunggu Verifikasi Admin`.
  - **Riwayat (`rejected`, `expired`, `cancelled`):** Menampilkan badge status dan **alasan penolakan** dari Admin apabila ditolak.

---

## 6. Persyaratan Non-Fungsional

### 6.1 Performa & Konkurensi
- **Pencegahan Race Condition:** Pembuatan pesanan dan perubahan status kursi wajib menggunakan transaksi database (`DB::transaction`) dengan *pessimistic locking* (`lockForUpdate`) serta constraint integritas data sehingga mustahil dua pesanan aktif memiliki kursi yang sama pada satu showtime.
- **Efisiensi Kuota KinoCheck API:** Hasil endpoint `/trailers/trending` dan `/trailers/latest` serta pencarian film di-cache di sisi server (mis. TTL 15–60 menit) untuk menjaga konsumsi jauh di bawah batas 1.000 request/hari.
- **Responsivitas UI (Inertia v3):** Memanfaatkan *deferred props* (dengan skeleton loading sesuai `DESIGN.md`/aturan Inertia v3) bila dibutuhkan pada daftar katalog/antrean besar, serta menjaga *bundle* halaman pemesanan ringan (tanpa library berat yang tidak perlu).
- **Optimasi Query:** Tidak ada masalah N+1 query pada daftar jadwal, peta kursi, maupun antrean verifikasi Admin.

### 6.2 Keamanan & Integritas Data
- **Otorisasi Ketat:** Setiap endpoint Admin dilindungi middleware autentikasi & role `Admin`. Setiap endpoint pesanan/upload bukti/e-ticket pembeli dilindungi Policy kepemilikan (`order.user_id === auth.id`).
- **Keamanan File Upload:**
  - Bukti pembayaran disimpan di disk privat (`storage/app/private/...`) dan **tidak** dapat diakses publik lewat URL langsung; hanya dapat dilihat oleh pemilik pesanan dan Admin melalui controller terotorisasi.
  - Validasi MIME type aktual (bukan hanya ekstensi) dan batas ukuran file pada bukti bayar, gambar QR Code, poster film, dan foto pemeran.
- **Snapshot Transaksi:** Perubahan harga jadwal atau penghapusan/penonaktifan metode pembayaran setelah pesanan dibuat tidak merusak data pesanan yang sudah tercatat.
- **Audit Trail Sederhana:** Setiap keputusan verifikasi mencatat siapa Admin yang memverifikasi (`verified_by`), waktu verifikasi (`verified_at`), dan alasan penolakan (`rejection_reason`).

### 6.3 Aksesibilitas & Responsivitas (`DESIGN.md` Section 8)
- **Layout Responsif:** *Desktop-first* (`≥1024px`) menampilkan 3 kolom penuh. Pada layar `<1024px` (tablet/mobile): Sidebar berubah menjadi *bottom navigation bar*, Panel Detail berpindah ke bawah peta kursi, dan DatePicker mendukung gulir horizontal (*horizontal scroll*).
- **Aksesibilitas Peta Kursi:**
  - Setiap tombol kursi wajib memiliki `aria-label` deskriptif (contoh: `"Row 4, Seat 6, available"` atau `"VIP, Seat 5, selected"`).
  - Status terpilih menggunakan `aria-pressed="true/false"`.
  - Status kursi tidak hanya bergantung pada warna: kursi `RESERVED` memiliki pola/garis/ikon pembeda non-warna dan status non-interaktif (`disabled` / `aria-disabled="true"`).
- **Kontras & Fokus:**
  - Teks fungsional minimal menggunakan `#8A8F98` (memenuhi kontras WCAG AA di atas `#FFFFFF`), sedangkan `#A9ADB5` hanya untuk caption dekoratif non-kritis.
  - Teks putih di atas chip aktif biru menggunakan angka tanggal bold `≥18px` atau aksen biru yang lebih gelap (`#3FA9D8`) pada kontrol teks kecil.
  - Seluruh elemen interaktif memiliki *focus ring* `2px solid #6DBFE6` dengan `outline-offset: 2px`.
  - Menghormati preferensi sistem `prefers-reduced-motion`.

### 6.4 Reliabilitas Scheduler
- Laravel Scheduler menjalankan command pembersihan pesanan `pending_payment` yang kedaluwarsa setiap 1 menit.
- Command harus bersifat *idempotent*, memakai transaksi + lock, dan secara mutlak mengecualikan status `waiting_verification`, `confirmed`, `rejected`, `expired`, serta `cancelled`.

---

## 7. Acceptance Criteria & Prioritas Rilis

### 7.1 Acceptance Criteria Terukur per Fitur Utama

| ID | Modul | Kriteria Penerimaan (*Acceptance Criteria*) |
|---|---|---|
| **AC-01** | **Autentikasi & RBAC** | Pengguna dapat mendaftar sebagai `customer` dan login. Akses ke rute `/admin/*` oleh `customer` atau Guest selalu ditolak (`403` atau redirect login). Guest yang menekan tombol `Total Checkout` diarahkan ke halaman login tanpa error sistem. |
| **AC-02** | **Admin Film via KinoCheck API** | Di form Tambah Film Admin, pencarian dengan TMDB ID / IMDb ID / pemilihan dari `/trailers/trending` atau `/trailers/latest` otomatis mengisi Judul, Genre, Tahun/Tanggal Rilis, YouTube Video ID, Thumbnail, dan ID referensi. Admin dapat melengkapi Sinopsis, Durasi (`> 0` menit), Poster Vertikal, dan Daftar Pemeran secara lokal sebelum menyimpan. |
| **AC-03** | **Admin Film Manual & Fallback** | Admin dapat menambah film sepenuhnya secara manual tanpa memanggil KinoCheck API. Apabila KinoCheck API mengembalikan error/timeout/`429`, sistem menampilkan pesan jelas dan mengarahkan Admin ke input manual tanpa *crash*. Halaman pembeli selalu menampilkan data dari DB lokal meski KinoCheck API offline. |
| **AC-04** | **Admin Lokasi, Studio, & Jadwal** | Admin dapat membuat Lokasi, Studio berlayout `R1–R7` (8+8 atau 9+9) + `VIP` (4+4), dan Jadwal Tayang dengan harga Reguler & VIP terpisah. Sistem menolak pembuatan jadwal yang jamnya bertumpukan di studio yang sama. |
| **AC-05** | **Admin Metode Pembayaran** | Admin dapat menambah, mengedit, dan mengaktifkan/menonaktifkan metode pembayaran Bank, E-Wallet, dan QR Code (upload gambar QR). Hanya metode berstatus Aktif yang tampil di halaman pembayaran pembeli. |
| **AC-06** | **Layar Pemesanan 3 Kolom (`DESIGN.md`)** | Layar pembeli menampilkan Sidebar, Header, DatePicker 9 hari, Screen, SeatMap (`R1–R7` + `VIP`), Seats Info Legend (`AVAILABLE`, `RESERVED`, `BUYOUT`, `SELECTED`), serta Detail Panel (Poster + gradient fade, `DurationBadge`, tombol Play trailer YouTube, Genre, Synopsis, `Full Cast`, dan `Total Checkout`). Klik kursi `AVAILABLE` mengubah status visualnya menjadi `SELECTED` dan memperbarui label kursi & total harga pada `Total Checkout` secara akurat. |
| **AC-07** | **Checkout, Hold `RESERVED`, & Concurrency** | Saat pembeli login mengklik `Total Checkout`, pesanan terbuat dengan status `pending_payment`, `expires_at = +15 menit`, dan kursi terkunci `RESERVED` bagi pengguna lain. Jika dua permintaan Checkout memilih kursi yang sama secara bersamaan, tepat satu permintaan berhasil dan satu lainnya ditolak dengan pesan kursi sudah terisi. |
| **AC-08** | **Pembayaran Manual & Upload Bukti** | Di halaman pembayaran, pembeli melihat countdown timer dan daftar rekening/e-wallet/QR aktif. Mengunggah file bukti bayar valid sebelum `expires_at` mengubah status pesanan menjadi `waiting_verification`. Setelah berstatus `waiting_verification`, berjalannya scheduler auto-expire **tidak** mengubah pesanan menjadi `expired` dan **tidak** melepas kursi `RESERVED`. |
| **AC-09** | **Kedaluwarsa Otomatis (*Auto-Expire*)** | Pesanan berstatus `pending_payment` yang melewati `expires_at` tanpa upload bukti otomatis berubah menjadi `expired` oleh scheduler (dalam ≤ 1 menit setelah lewat batas), dan seluruh kursinya kembali berstatus `AVAILABLE`. Upload bukti bayar setelah melewati `expires_at` ditolak server. |
| **AC-10** | **Verifikasi Admin & E-Ticket** | Admin dapat melihat pratinjau bukti bayar pada antrean `waiting_verification`. Klik **Setujui** mengubah pesanan menjadi `confirmed`, mengubah status kursi menjadi `BUYOUT` (`#6DBFE6`), dan menerbitkan E-Ticket di menu **Tickets** pembeli. Klik **Tolak** mewajibkan pengisian alasan penolakan, mengubah pesanan menjadi `rejected`, mengembalikan kursi ke `AVAILABLE`, dan menampilkan alasan penolakan kepada pembeli. |
| **AC-11** | **Keamanan & Aksesibilitas** | File bukti pembayaran tidak dapat diakses lewat URL publik tanpa autentikasi/otorisasi pemilik atau Admin. Setiap elemen kursi memiliki `aria-label` lengkap dan `aria-pressed`, serta kursi `RESERVED` memiliki pembeda non-warna. |

### 7.2 Urutan Prioritas Rilis

#### Fase 1 — MVP (Target Rilis Utama)
Seluruh lingkup inti yang membangun workflow *end-to-end* yang utuh dan siap dipakai:
1. **Fondasi & Auth:** Sistem autentikasi User & Admin, RBAC middleware/policy, struktur layout 3 kolom `DESIGN.md` + responsivitas dasar.
2. **Master Data Admin:** CRUD Lokasi & Studio (generator layout `R1–R7` & `VIP`), CRUD Film (KinoCheck API lookup/trending + lengkapi data lokal + input manual), CRUD Jadwal Tayang, CRUD Metode Pembayaran Manual (Bank/E-Wallet/QR).
3. **Alur Pemesanan Pembeli:** Layar 3 kolom (`Header`, `DatePicker`, `SeatMap`, `MovieHero` + modal trailer YouTube, `Full Cast`, `Total Checkout`), menu `Search`, `Movies`, `Location`, `Settings`, `Profile`.
4. **Transaksi & Verifikasi:** Checkout atomik + Hold `RESERVED` (15 menit), halaman bayar + upload bukti transfer privat, scheduler auto-expire, antrean verifikasi Admin (Setujui → `BUYOUT` / Tolak + alasan → `AVAILABLE`), dan E-Ticket di menu `Tickets`.
5. **Pengujian Otomatis (Pest):** Feature tests untuk concurrency lock kursi, transisi state pesanan, pengecualian timer untuk `waiting_verification`, fallback KinoCheck API, dan otorisasi Admin/User.

#### Fase 2 — Peningkatan Pasca-MVP (*Future Enhancements*)
Fitur bernilai tambah yang sengaja ditunda agar MVP tetap ramping:
1. Pemindai/validasi QR E-Ticket khusus petugas pintu studio (*check-in* tiket).
2. Notifikasi email/WhatsApp otomatis saat pesanan disetujui atau ditolak.
3. Integrasi *payment gateway* otomatis (QRIS dinamis / Virtual Account instan) berdampingan dengan opsi manual.
4. Laporan analitik penjualan & okupansi studio (export CSV/PDF) di Dashboard Admin.
5. Pembatalan/refund terkelola untuk tiket `confirmed` sesuai kebijakan bioskop.
