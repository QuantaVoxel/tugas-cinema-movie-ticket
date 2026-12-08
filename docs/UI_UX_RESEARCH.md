# Riset UI/UX & Audit Sistem Desain — Cinema Ticket (v2)

> **Status:** Dokumen Riset & Spesifikasi Arsitektur Desain (Deliverable Tiket `#30`)  
> **Cakupan:** Audit kondisi UI/UX eksisting, kajian ergonomi & aksesibilitas (Nielsen + WCAG 2.1 AA), spesifikasi palet **Dark Mode (Default)** & **Light Mode**, desain 4 status kursi multi-sinyal, dan arsitektur **Sidebar Collapsible + Mobile Drawer** untuk Client & Admin.  
> **Sumber Kebenaran Implementasi:** [`DESIGN.md`](../DESIGN.md) (Design System v2).

---

## 1. Ringkasan Eksekutif

Antarmuka **Cinema Ticket** versi v1 dibangun langsung dari satu referensi tangkapan layar Light Mode statis (`docs/ui-principt-reference.png`). Meskipun tampilan awal kursi terlihat bersih untuk prototipe desktop sempit, audit menyeluruh terhadap komponen inti (`AppShell.tsx`, `Sidebar.tsx`, `SeatMap.tsx`, `MovieDetailPanel.tsx`, `AdminShell.tsx`, primitif `ui/*`, serta halaman Client & Admin) menemukan lima masalah struktural:

1. **Ketergantungan total pada Light Mode dan nilai hex hard-coded:** Seluruh UI memakai warna statis seperti `#FFFFFF`, `#F8F8F9`, `#EEF0F2`, `#23262D`, `#E8402F`, dan `#6DBFE6` di puluhan file (`Dashboard.tsx` 66 kemunculan, `TicketShow.tsx` 64, `VerificationInspector.tsx` 49, `AdminShell.tsx` 31, `Sidebar.tsx` 26, `SeatMap.tsx` 24). Pengguna malam hari mengalami silau layar terang, dan tidak ada mekanisme tema maupun token semantik.
2. **Kegagalan kontras WCAG 2.1 AA pada elemen fungsional & status kursi:** Teks putih di atas `#6DBFE6` hanya **2,09:1**, putih di atas `#E8402F` hanya **3,92:1**, teks `#A9ADB5` di atas `#FFFFFF` hanya **2,25:1**, dan kursi `AVAILABLE` (`#E8E9EC`) di atas lantai `#F8F8F9` hanya **1,14:1** (nyaris menyatu dengan latar).
3. **Navigasi sempit ikon-saja (Client) & sidebar kaku tanpa pengelompokan (Admin):** `Sidebar.tsx` Client mengunci lebar `88px` (`76px` compact) tanpa label teks dan tanpa tooltip aksesibel (hanya atribut HTML `title`), sehingga pengguna baru harus menebak arti ikon. Sebaliknya, `AdminShell.tsx` mengunci lebar `228px`/`236px` tanpa mode lipat (*collapse*) sehingga memakan ruang kerja pada layar split-pane padat seperti verifikasi FIFO dan manajemen studio.
4. **Diferensiasi status kursi & ergonomi sentuh belum aman untuk buta warna dan mobile:** `BUYOUT` dan `SELECTED` hanya dibedakan oleh warna biru vs merah tanpa simbol internal/cincin fokus yang kontras, sementara area klik kursi di `SeatMap.tsx` (`13px–15px`) terlalu rapat untuk jari di layar HP dan belum ada *sticky checkout bar* saat panel detail film turun ke bawah layar.
5. **Responsivitas & kepadatan layar laptop/mobile:** `AppShell` memaksa kontainer terpusat `max-w-[1040px]`–`1180px` dengan tinggi kaku `lg:max-h-[820px]`, `BookingPayment` memakai `lg:overflow-hidden` yang rentan memotong konten di layar 720p–768p, dan menu mobile Admin berupa grid inline di header yang mendorong konten ke bawah tanpa backdrop atau *focus management*.

Riset ini merumuskan **Design System v2** dengan identitas **Cinematic Obsidian Slate (Dark Mode default)** yang ramah mata di ruang gelap tanpa efek silau *pure-black* (`#000000`), berpasangan dengan **Matinee Daylight (Light Mode)** untuk penggunaan siang hari dan pencahayaan terang, disertai sidebar *collapsible* terpadu, drawer mobile yang konsisten, serta sistem token semantik terverifikasi **WCAG 2.1 AA**.

---

## 2. Audit Kondisi UI/UX Saat Ini

### 2.1 Temuan per Komponen & Halaman

| Area / File | Kondisi Saat Ini | Masalah UI/UX & Dampak |
|---|---|---|
| `resources/css/app.css` & `resources/views/app.blade.php` | `:root` hanya mendefinisikan token Light statis; `html` menetapkan `color-scheme: light`; `app.blade.php` memuat `Inter` & `Poppins`, sedangkan `@theme` menyebut `'Gilroy'` yang tidak dimuat. | Tidak ada dukungan Dark Mode, tidak ada script anti-FOUC sebelum mount React, inkonsistensi metrik font, dan tidak ada token semantik elevasi/status (`success`, `warning`, `danger`, `info`). |
| `resources/js/components/cinema/Sidebar.tsx` | Desktop: `w-[88px]` / `w-[76px]` ikon-saja + `title` native + kartu profil `44×80px` di bawah. Mobile: fixed bottom nav 6 tombol ikon-saja tanpa label. | **Recognition rather than recall (Nielsen #6) gagal:** pengguna harus menebak ikon *Tickets*, *Search*, *Movies*, *Settings*, dan *Locations*. `title` native lambat muncul dan tidak bekerja pada navigasi keyboard/sentuh. Bottom bar mobile menutupi area bawah dengan `pb-20` statis dan menyembunyikan akses *Panel Admin* bagi admin. |
| `resources/js/components/cinema/AppShell.tsx` | Kontainer terpusat `max-w-[1040px]` / `1180px` dengan `sm:rounded-[28px]` dan `lg:h-[calc(100vh-2.5rem)] lg:max-h-[820px]`. | Pada monitor lebar, bingkai kartu besar membuang ruang kerja efektif; pada laptop 1366×768, `viewportFit` berisiko menciptakan *nested scrollbars* antara `main` dan `detailPanel`. |
| `resources/js/components/cinema/SeatMap.tsx` | Kursi `13–15px` (VIP `30–35px`) dengan palet hardcoded `#E8E9EC`, `#555A5F`, `#6DBFE6`, `#E8402F`. Hanya `reserved` yang memiliki ikon `×`. Row label `#C9CCD2` di `#F8F8F9`. | Kursi `AVAILABLE` hampir tidak terlihat batasnya (`1,14:1`), label baris `R1–VIP` sangat pudar (`1,50:1`), `BUYOUT` vs `SELECTED` hanya dibedakan warna, dan kursi berdempetan (`gap-[3px]`) rawan salah ketuk di mobile. |
| `resources/js/components/cinema/MovieDetailPanel.tsx` & `Header.tsx` | Poster fade memakai gradient hardcoded ke `#FFFFFF`. `Header.tsx` memakai caption `#A9ADB5` (`10px`) dan istilah campuran Inggris-Indonesia (`buy tickets online`, `today is`, `Seats Info`, `Full Cast`). | Gradient putih akan tampak sebagai blok terang yang merusak poster di Dark Mode. Caption `#A9ADB5` gagal kontras (`2,25:1`). Campuran bahasa mengurangi kejelasan semantik bagi pengguna lokal. |
| `resources/js/pages/customer/BookingHome.tsx` | Strip Lokasi (`<select>`) dan tab Film diletakkan berhimpit horizontal di atas `DatePicker`; `DetailPanel` turun ke bawah di layar `<1024px`. | Pada mobile atau daftar film banyak, pengguna kehilangan konteks film/harga dan tombol `Checkout` menghilang di bawah lipatan layar (*below the fold*) saat memilih kursi. |
| `resources/js/components/admin/AdminShell.tsx` | Desktop sidebar lebar tetap `228px`/`236px` dengan 6 menu datar tanpa grup. Header mobile memakai toggle grid 2–3 kolom inline. | Tidak bisa dilipat saat Admin membutuhkan ruang ekstra untuk verifikasi bukti bayar atau jadwal tayang. Menu datar tidak memisahkan tugas mendesak (Verifikasi FIFO) dari master data. Menu mobile inline menggeser konten dan tidak menampilkan badge jumlah antrean. |
| `resources/js/pages/admin/verifications/Index.tsx` & `VerificationInspector.tsx` | `SplitPane` membagi antrean kiri dan inspektor kanan; tombol Approve/Reject di bagian bawah inspektor; 49+ hex Light hardcoded. | Di layar sempit/mobile, admin harus menggulir jauh melewati pratinjau dan metadata untuk menekan Approve/Reject. Pratinjau bukti bayar berlatar terang menyilaukan saat digunakan malam hari. |
| `resources/js/pages/customer/BookingPayment.tsx`, `Tickets.tsx`, `TicketShow.tsx`, `Movies.tsx`, `Search.tsx`, `Locations.tsx`, `Settings.tsx`, `Login.tsx` | Seluruh kartu, badge, input, modal, drawer, dan e-ticket memakai kelas Tailwind hex statis (`bg-white`, `bg-[#F8F8F9]`, `text-[#23262D]`, `border-[#EEF0F2]`). | Tidak ada pewarisan tema otomatis; setiap perubahan warna menuntut pengeditan puluhan komponen secara manual jika tidak dikonsolidasikan ke semantic CSS variables. |

### 2.2 Audit Kontras WCAG 2.1 AA pada Palet Lama (Terukur)

Pengukuran matematis rasio luminansi relatif (WCAG 2.1) terhadap pasangan warna eksisting menunjukkan sejumlah pelanggaran kritis:

| Pasangan Elemen Lama | Warna Depan | Warna Latar | Rasio Terukur | Target WCAG AA | Status |
|---|---|---|---|---|---|
| Teks judul utama | `#23262D` | `#FFFFFF` | **15,07 : 1** | ≥ 4,5 : 1 | Lulus |
| Teks sekunder | `#6B7078` | `#FFFFFF` | **4,97 : 1** | ≥ 4,5 : 1 | Lulus |
| Teks muted fungsional | `#8A8F98` | `#FFFFFF` | **3,25 : 1** | ≥ 4,5 : 1 | **Gagal** (hanya cukup untuk teks besar ≥18pt) |
| Caption (`Header.tsx`, `SectionTitle`) | `#A9ADB5` | `#FFFFFF` | **2,25 : 1** | ≥ 4,5 : 1 | **Gagal Kritis** |
| Row label kursi (`R1–R7, VIP`) | `#C9CCD2` | `#F8F8F9` | **1,50 : 1** | ≥ 4,5 : 1 | **Gagal Kritis** |
| Teks putih di tombol Primary (`Checkout`) | `#FFFFFF` | `#E8402F` | **3,92 : 1** | ≥ 4,5 : 1 | **Gagal** (untuk teks 12–14px) |
| Teks putih di tombol/chip Accent (`DateChip`, `Badge`) | `#FFFFFF` | `#6DBFE6` | **2,09 : 1** | ≥ 4,5 : 1 | **Gagal Kritis** |
| Teks putih di `#3FA9D8` (`accent-blue-accessible`) | `#FFFFFF` | `#3FA9D8` | **2,69 : 1** | ≥ 4,5 : 1 | **Gagal** |
| Kursi `AVAILABLE` di atas lantai peta kursi | `#E8E9EC` | `#F8F8F9` | **1,14 : 1** | ≥ 3,0 : 1 | **Gagal Kritis** (SC 1.4.11) |
| Kursi `BUYOUT` di atas lantai peta kursi | `#6DBFE6` | `#F8F8F9` | **1,98 : 1** | ≥ 3,0 : 1 | **Gagal** (SC 1.4.11) |

---

## 3. Landasan Kaidah UI/UX & Rekomendasi Strategis

### 3.1 Heuristik Nielsen & Penerapannya

1. **Visibility of System Status (Heuristik #1):**
   - Antrean verifikasi Admin (`waiting_verification`) tampil sebagai badge numerik langsung di item menu *Verifikasi* (baik saat sidebar expanded, collapsed berupa dot/mini-badge, maupun di header mobile).
   - Pada pemilihan kursi, jumlah kursi terpilih (`2/6 kursi`), subtotal, dan status jadwal aktif selalu terlihat di ringkasan checkout (termasuk sticky bar di mobile).
   - Status tema aktif (Dark/Light) dan status lipat sidebar terlihat eksplisit dan sinkron lintas tab/halaman.
2. **Match Between System and the Real World (Heuristik #2):**
   - Bahasa antarmuka disatukan konsisten ke **Bahasa Indonesia** yang ringkas dan berorientasi tindakan (mengganti sisa teks Inggris template seperti `"buy tickets online"`, `"today is"`, `"Seats Info"`, `"Full Cast"` di area publik, sambil tetap mempertahankan istilah domain baku seperti `AVAILABLE`, `RESERVED`, `BUYOUT`, `SELECTED` pada legenda status kursi agar selaras dengan istilah operasional).
   - Peta kursi merepresentasikan orientasi ruang auditorium nyata: layar proyektor berlekuk lembut di depan, lorong tengah jelas, jarak *walkway* setelah `R2`, dan kursi `VIP` yang lebih lebar di baris belakang.
3. **User Control & Freedom (Heuristik #3):**
   - Pengguna bebas berpindah Dark ↔ Light Mode kapan saja melalui toggle persisten di sidebar/header tanpa memuat ulang halaman.
   - Sidebar desktop dapat diperluas untuk kejelasan penuh atau dilipat menjadi `72px` saat fokus pada peta kursi atau inspeksi bukti bayar.
4. **Consistency & Standards (Heuristik #4):**
   - Client dan Admin berbagi **satu keluarga komponen UI dan skala token semantik** yang sama (radius, tipografi, ring fokus, badge status, modal, drawer), dibedakan oleh struktur navigasi dan kepadatan konten yang sesuai peran.
5. **Error Prevention & Recognition Rather Than Recall (Heuristik #5 & #6):**
   - Setiap item navigasi menampilkan **ikon + label teks** pada mode default (expanded), serta **tooltip instan** saat collapsed.
   - Kursi non-interaktif (`RESERVED` & `BUYOUT`) dibedakan melalui kombinasi warna, ikon/pola geometris, dan state `disabled` sehingga tidak menimbulkan harapan klik palsu.
6. **Flexibility & Efficiency of Use (Heuristik #7):**
   - Admin dibekali pengelompokan navigasi berbasis frekuensi kerja, pintasan keyboard di antrean verifikasi, dan opsi meluaskan ruang kerja dengan melipat sidebar.
7. **Aesthetic & Minimalist Design (Heuristik #8):**
   - Membuang efek visual generik (gradien dekoratif berlebih, kartu serba bayangan tebal, teks all-caps berkepanjangan) dan memfokuskan aksen visual hanya pada **tindakan utama (Crimson)** dan **status aktif/lunas (Cerulean)**.

### 3.2 Ergonomi Dark Mode Sinematik (Anti Pure-Black Glare)

Penggunaan warna hitam murni `#000000` dengan teks putih murni `#FFFFFF` pada antarmuka produktivitas atau bioskop memicu fenomena *halation* (teks tampak berpendar/berbayang bagi pengguna astigmatisma) dan menciptakan kelelahan kontras ekstrem saat mata berpindah antar layar.

Prinsip ergonomi Dark Mode yang diterapkan:
- **Kanvas obsidian bernuansa slate dingin (`#0B0E14`):** Meniru kegelapan auditorium bioskop yang terkalibrasi tanpa menyentuh luminansi 0%.
- **Elevasi berbasis kecerahan tonal, bukan bayangan tebal:** Di Dark Mode, permukaan yang lebih tinggi secara fisik lebih terang satu tingkat (`#0B0E14` kanvas → `#0E121B` lantai peta kursi → `#121621` permukaan utama → `#181E2C` kartu/popover → `#1F2738` chip/hover) dan dibatasi garis tipis `1px` (`#232B3E`) agar hierarki tetap tegas.
- **Teks utama Off-White (`#F3F6FA`):** Memberikan kontras sangat nyaman **16,67:1** terhadap `#121621` tanpa silau `#FFFFFF` murni.
- **Lapisan media & poster film:** Poster film di Dark Mode tidak memakai pudar putih melainkan gradien ke `--bg-surface` (`#121621`) agar menyatu alami ke dalam panel detail.

### 3.3 Tipografi & Ritme Spasi

- **Font Pairing:**
  - **Display / Judul / Angka Utama:** `Plus Jakarta Sans` (weights `500`, `600`, `700`, `800`) — geometris modern, berkarakter editorial tanpa kesan template generik, serta memiliki proporsi angka yang kuat untuk tanggal dan ringkasan KPI.
  - **Body / Label / Tabel Padat:** `Inter` (weights `400`, `500`, `600`) — keterbacaan optimal pada ukuran kecil `11px–14px` di form dan panel admin.
  - **Monospace / Kode & Numerik Presisi:** `JetBrains Mono` (weights `500`, `600`) — wajib digunakan bersama `font-variant-numeric: tabular-nums` pada kode booking (`CNM-...`), kode kursi (`R8-S5`), timer hitung mundur (`14:32`), jam tayang (`19:45`), dan kolom nominal uang di tabel Admin.
- **Ritme Spasi:** Sistem grid **4px** (`4, 8, 12, 16, 20, 24, 32, 40px`) dengan panjang baris paragraf (sinopsis, catatan penolakan) dijaga nyaman di kisaran `55–75` karakter.

---

## 4. Spesifikasi Palet Warna Baru: Dark Mode (Default) vs Light Mode

Seluruh warna didefinisikan sebagai **Semantic CSS Variables** sehingga tidak ada warna hex mentah di dalam komponen halaman.

### 4.1 Identitas Dual-Accent Baru (Cinema Crimson & Projector Cerulean)

Mengapa tidak sekadar menyalin `#E8402F` dan `#6DBFE6`?
- `#E8402F` lama gagal WCAG AA (3,92:1) untuk teks putih di tombol CTA. Dalam Design System v2, **Cinema Crimson** disempurnakan menjadi `#D43227` (Dark) / `#C82A1F` (Light) untuk permukaan tombol berlabel putih (**4,90:1** & **5,52:1**), serta `#FF7369` (Dark) / `#C4261B` (Light) untuk teks/ikon tautan di atas permukaan netral.
- `#6DBFE6` lama gagal parah (2,09:1) dengan teks putih. Dalam Design System v2, **Projector Cerulean** dibagi tegas antara:
  - **Fill dengan teks putih:** `#0275B2` (Dark, **5,01:1**) dan `#0273B0` (Light, **5,14:1**) untuk chip tanggal aktif, tombol aksen, dan badge aktif.
  - **Teks/ikon/kursi BUYOUT di Dark Mode:** `#38BDF8` / `#29A8DF` yang bercahaya jernih di latar gelap (**8,43:1** & **6,92:1**).

### 4.2 Matriks Token Lengkap & Pengukuran Kontras (WCAG 2.1 AA)

#### A. Permukaan, Garis, & Teks

| Semantic Token | Dark Mode (Default) | Light Mode | Peran & Rasio Kontras Terukur |
|---|---|---|---|
| `--bg-canvas` | `#0B0E14` | `#ECEFF5` | Latar luar halaman / viewport |
| `--bg-surface` | `#121621` | `#FFFFFF` | Permukaan utama shell, panel, kartu dasar |
| `--bg-elevated` | `#181E2C` | `#F6F8FB` | Kartu terangkat, dropdown, popover, header sidebar |
| `--bg-subtle` | `#1F2738` | `#E9EDF4` | Chip inaktif, tombol nav sekunder, pill latar |
| `--bg-seatmap` | `#0E121B` | `#F2F5FA` | Lantai auditorium peta kursi |
| `--bg-screen` | `#232B3D` | `#DCE2EE` | Grafik layar proyektor bioskop |
| `--border-subtle` | `#232B3E` | `#E1E5EE` | Garis pemisah struktural antar zona (1px) |
| `--border-control` | `#566482` | `#8792A8` | Border input, tombol outline (`3,05:1` Dark / `3,13:1` Light vs `--bg-surface`) |
| `--text-primary` | `#F3F6FA` | `#141821` | Judul, angka, nilai utama (`16,67:1` Dark / `17,76:1` Light vs `--bg-surface`) |
| `--text-secondary` | `#B6C1D4` | `#465064` | Body copy, label form, tab inaktif (`9,95:1` Dark / `8,10:1` Light) |
| `--text-muted` | `#8E99B2` | `#616C80` | Subjudul, hint, metadata (`6,32:1` Dark / `5,30:1` Light vs `--bg-surface`; `5,23:1` / `4,51:1` vs `--bg-subtle`) |
| `--text-faint` | `#77839E` | `#626E84` | Label baris `R1–R7, VIP` di atas `--bg-seatmap` (`4,93:1` Dark / `4,71:1` Light) |
| `--text-on-accent` | `#FFFFFF` | `#FFFFFF` | Teks di atas `--accent-primary` & `--accent-secondary` |

#### B. Aksen & Status Semantik

| Semantic Token | Dark Mode (Default) | Light Mode | Rasio Kontras Terukur |
|---|---|---|---|
| `--accent-primary` | `#D43227` | `#C82A1F` | Teks `#FFFFFF` di atasnya: **4,90:1** (Dark) / **5,52:1** (Light) |
| `--accent-primary-hover` | `#BD291F` | `#B22319` | Hover CTA utama (**>5,5:1** dengan `#FFFFFF`) |
| `--accent-primary-ink` | `#FF7369` | `#C4261B` | Teks/ikon aksen di `--bg-surface`: **6,80:1** (Dark) / **5,77:1** (Light) |
| `--accent-primary-soft` | `rgba(212, 50, 39, 0.16)` | `rgba(200, 42, 31, 0.10)` | Highlight item nav aktif / badge lembut |
| `--accent-secondary` | `#0275B2` | `#0273B0` | Teks `#FFFFFF` di atasnya: **5,01:1** (Dark) / **5,14:1** (Light) |
| `--accent-secondary-ink` | `#38BDF8` | `#0369A1` | Teks/ikon aksen biru di `--bg-surface`: **8,43:1** (Dark) / **5,93:1** (Light) |
| `--accent-secondary-soft` | `rgba(56, 189, 248, 0.15)` | `rgba(2, 115, 176, 0.10)` | Latar badge info / cabang aktif |
| `--focus-ring` | `#38BDF8` | `#0284C7` | Outline 2px offset 2px untuk fokus keyboard |
| `--status-success-bg` / `-text` | `#102A24` / `#34D399` | `#ECFDF5` / `#047857` | **7,92:1** (Dark) / **5,21:1** (Light) |
| `--status-warning-bg` / `-text` | `#2B2110` / `#FBBF24` | `#FFFBEB` / `#B45309` | **9,47:1** (Dark) / **4,84:1** (Light) |
| `--status-danger-bg` / `-text` | `#2F1519` / `#FB7185` | `#FEF2F2` / `#B91C1C` | **6,28:1** (Dark) / **5,91:1** (Light) |
| `--status-info-bg` / `-text` | `#102536` / `#38BDF8` | `#EFF8FF` / `#0369A1` | **7,32:1** (Dark) / **5,52:1** (Light) |

---

## 5. Desain 4 Status Kursi (Multi-Sinyal & Ergonomi Sentuh)

Untuk memenuhi **WCAG 2.1 SC 1.4.1 (Use of Color)** dan **SC 1.4.11 (Non-text Contrast ≥ 3,0:1)**, keempat status kursi tidak boleh hanya dibedakan oleh warna. Setiap status wajib memiliki **kombinasi unik warna + bentuk/border + simbol internal + perilaku interaksi**.

### 5.1 Spesifikasi Visual 4 Status Kursi

| Status | Makna Domain | Dark Mode (di `--bg-seatmap` `#0E121B`) | Light Mode (di `--bg-seatmap` `#F2F5FA`) | Diferensiasi Non-Warna (Bentuk & Ikon) | Rasio Kontras vs Lantai |
|---|---|---|---|---|---|
| **`AVAILABLE`** | Kursi kosong, dapat dipilih | Body `#1C2333`, Border `1.5px` `#667596`, Base `#4B5875` | Body `#FFFFFF`, Border `1.5px` `#727E96`, Base `#9AA5BA` | Kontur **berbingkai terang (outlined/hollow cushion)** tanpa simbol di tengah; hover memunculkan fill lembut + skala `1.08×`. | **4,06:1** (Dark border) / **3,74:1** (Light border) |
| **`RESERVED`** | Sedang ditahan (`pending_payment` / `waiting_verification`) | Body `#2D3548`, Border `#5D6987` (muted), Base `#222938`, Simbol `×` `#CBD4E6` | Body `#525C70`, Border `#404959`, Base `#38404F`, Simbol `×` `#FFFFFF` | Fill solid **desaturated/redup** + ikon **silang (`×`)** di tengah (kontras `×` **8,22:1** Dark / **6,72:1** Light); `cursor: not-allowed`, `disabled`. | **3,42:1** (Dark rim) / **6,15:1** (Light body) |
| **`BUYOUT`** | Sudah lunas terjual (`confirmed`) | Body `#29A8DF`, Base `#1B82B0`, Simbol titik/kunci `#07131E` | Body `#0284C7`, Base `#036294`, Simbol titik/kunci `#FFFFFF` | Fill solid **Projector Cerulean** + **ikon kunci/dot solid kecil** (atau pola garis horizontal halus pada VIP) yang membedakannya dari `SELECTED`; `disabled`. | **6,92:1** (Dark) / **3,75:1** (Light) |
| **`SELECTED`** | Dipilih oleh pengguna saat ini | Body `#E13B30`, Base `#A8241C`, Ring `2px` `#FF8A80`, Simbol `✓` `#FFFFFF` | Body `#C82A1F`, Base `#941C14`, Ring `2px` `#FCA5A5`, Simbol `✓` `#FFFFFF` | Fill **Cinema Crimson** + **cincin halo luar (outer ring)** + skala `1.08×` + **ikon centang (`✓`) / titik aktif putih** di tengah; `aria-pressed="true"`. | **4,34:1** (Dark) / **5,05:1** (Light) |

### 5.2 Ergonomi Ukuran & Tata Letak Peta Kursi (Desktop & Mobile)

- **Area Sentuh (Hit Target):** Meskipun visual kursi di layar tetap proporsional (`16×12px` standar dan `34×14px` VIP pada desktop; `18×14px` pada mobile), tombol `<button>` pembungkus kursi memakai padding minimum sehingga target klik/tap memiliki bidang interaktif yang nyaman, serta disediakan pembungkus horizontal scroll halus (`overflow-x-auto`) pada layar sangat sempit (`< 380px`) agar 18 kolom (`9+9`) tidak merusak lebar halaman (*zero horizontal page overflow*).
- **Sticky Mobile Checkout Bar:** Pada layar `< 1024px` (di mana `MovieDetailPanel` berada di bawah peta kursi), `BookingHome` menampilkan bar ringkasan melayang ringan (*sticky bottom bar*) begitu ≥ 1 kursi dipilih, menampilkan jumlah kursi + total harga + tombol `Checkout` agar pengguna tidak perlu menggulir ke bawah hanya untuk menyelesaikan pemesanan.
- **Legenda (`Seats Info` / `Keterangan Kursi`):** Menampilkan ikon kursi identik dengan 4 diferensiasi non-warna di atas, menggunakan label terbaca (`10px`, kontras ≥ `4,5:1` di `--text-secondary`) agar mudah dipindai oleh pengguna baru.

---

## 6. Arsitektur Sidebar Collapsible & Navigasi Mobile (Client & Admin)

### 6.1 Dimensi, Persistensi, & Perilaku Desktop (`>= 1024px`)

Keduanya (`Sidebar` Client dan `AdminShell` Sidebar) mengadopsi arsitektur **Collapsible Rail** yang konsisten:

| Properti | Mode Expanded (Default) | Mode Collapsed |
|---|---|---|
| **Lebar Desktop** | Client: **`240px`** · Admin: **`256px`** | Client & Admin: **`72px`** |
| **Header Sidebar** | Logo Shield `"M"` + Nama Brand (`Cinema Ticket` / `Cinema Admin`) + tombol collapse (`PanelLeftClose`) | Logo Shield `"M"` terpusat + tombol expand (`PanelLeftOpen`) sejajar rapi atau di atas garis pemisah |
| **Item Navigasi** | Ikon (`18–20px`) + Label teks (`13px`) + badge opsional (kanan) + indikator bar aktif `3px` di tepi kiri | Ikon terpusat dalam tile `44×44px` (`radius 12px`) + dot/mini-badge absolut di sudut kanan atas ikon (jika ada notifikasi/antrean) |
| **Transisi Lebar** | `width 200ms cubic-bezier(0.2, 0, 0, 1)` (tanpa memicu *layout jitter* pada label: label memakai `whitespace-nowrap` dan fade/clip) | Sama, menghormati `prefers-reduced-motion` |
| **Persistensi State** | `localStorage` key terpisah per peran: `cinema-ticket:sidebar:client` & `cinema-ticket:sidebar:admin` (`"expanded"` \| `"collapsed"`), default `"expanded"`. | Tersimpan langsung saat tombol toggle diklik. |

### 6.2 Perilaku Tooltip Saat Collapsed

Atribut native HTML `title` **dilarang** sebagai satu-satunya mekanisme tooltip karena lambat (~800ms), tampilannya tidak seragam antar OS, tidak menghormati tema Dark/Light, dan tidak aktif saat fokus keyboard.

Aturan tooltip saat `collapsed === true`:
1. **Pemicu:** Muncul pada `:hover` (delay `100ms`) dan `:focus-visible` (instan `0ms`) pada setiap tombol navigasi, theme toggle, tombol switch layar, maupun tombol profil.
2. **Posisi & Lapisan:** Diposisikan mengambang di sebelah kanan rail (`left-[calc(100%+10px)] top-1/2 -translate-y-1/2`), `z-50`, dan **wajib** memastikan container `<aside>` tidak memasang `overflow-hidden` pada sumbu X (atau dirender melalui portal/layer bebas klip) sehingga tooltip tidak pernah terpotong tepi sidebar.
3. **Isi & Gaya:** Pill ringkas (`bg-[var(--bg-elevated)]`, border `1px solid var(--border-control)`, shadow elevasi, teks `12px` `--text-primary`) menampilkan nama menu + angka badge jika ada (mis. `"Verifikasi · 4 menunggu"`).
4. **Saat Expanded:** Tooltip dimatikan sepenuhnya agar tidak mengganggu pembacaan label.

### 6.3 Pengelompokan Menu Client & Admin

#### A. Navigasi Sidebar Client (`Sidebar.tsx`)

1. **Menu Utama (`Jelajahi & Tiket`):**
   - **Pesan Tiket** (`/`, ikon kursi/layar) — Beranda pemilihan kursi
   - **Film** (`/movies`, ikon reel) — Katalog Now Playing & Coming Soon
   - **Pencarian** (`/movies/search`, ikon kaca pembesar) — Pencarian lokal film & jadwal
   - **Lokasi Bioskop** (`/locations`, ikon pin lokasi; saat aktif memakai highlight Cerulean lembut `--accent-secondary-soft` + teks/ikon `--accent-secondary-ink`, bukan blok biru terang permanen yang mencuri fokus dari halaman lain!)
   - **Tiket Saya** (`/tickets`, ikon tiket) — E-Ticket & status pembayaran
2. **Utilitas & Akun (Footer Sidebar):**
   - **Theme Toggle:** Segmented pill `Gelap | Terang` saat expanded; ikon Sun/Moon `44×44px` + tooltip `"Ganti ke Mode Terang/Gelap"` saat collapsed.
   - **Panel Admin (Kondisional `user?.role === 'admin'`):** Tautan cepat menuju `/admin` dengan aksen Crimson lembut agar admin tidak perlu masuk ke halaman Settings dulu (juga tersedia di mobile drawer!).
   - **Pengaturan** (`/settings`, ikon gear)
   - **Kartu Akun / Masuk:** Menampilkan avatar + nama + email (expanded) atau avatar dengan menu popover (collapsed); jika guest, tombol CTA ringkas `Masuk` / `Daftar`.

#### B. Pengelompokan Menu Admin (`AdminShell.tsx`)

Mengelompokkan 6 menu Admin ke dalam 3 kategori semantik (label grup tampil di mode expanded; diganti pemisah garis tipis `1px` `--border-subtle` di mode collapsed):

1. **Grup 1 — Operasional:**
   - **Dashboard** (`/admin`) — Ringkasan metrik harian & status sistem
   - **Verifikasi** (`/admin/verifications`) — Antrean FIFO bukti bayar + **live badge jumlah `pendingVerificationsCount`** (merah/crimson jika > 0)
2. **Grup 2 — Katalog & Penjadwalan:**
   - **Film** (`/admin/movies`) — Manajemen film lokal & import KinoCheck
   - **Lokasi & Studio** (`/admin/venues`) — Bioskop, studio, dan layout kursi
   - **Jadwal Tayang** (`/admin/showtimes`) — Slot jadwal tayang & harga
3. **Grup 3 — Keuangan:**
   - **Metode Bayar** (`/admin/payment-methods`) — Rekening bank, e-wallet, dan QR code
4. **Footer Admin:**
   - **Theme Toggle** (`Gelap | Terang` atau ikon Sun/Moon saat collapsed)
   - **Layar Pembeli** (`/` — berpindah cepat ke antarmuka pemesanan pelanggan)
   - **Kartu Profil Admin** (avatar + nama + role badge + shortcut Pengaturan/Keluar)

### 6.4 Lokasi Theme Toggle (Konsisten Lintas Konteks)

1. **Desktop App Client & Admin:** Di bagian bawah sidebar (tepat di atas kartu akun/footer), selalu terakses 1 klik baik saat expanded maupun collapsed.
2. **Mobile Header Client & Admin (`<1024px`):** Ikon Sun/Moon ringkas (`36×36px`) di sisi kanan header atas (sebelum tombol hamburger menu), sehingga pengguna HP tidak perlu membuka drawer hanya untuk mengganti tema.
3. **Halaman Auth (`Login` / `Register`):** Ikon Sun/Moon di sudut kanan atas header kartu Auth, berdampingan dengan tautan `Beranda`.
4. **Halaman Settings:** Tersinkronisasi langsung dengan state global yang sama (`useTheme()` / `ThemeProvider`), sehingga mengganti tema di halaman mana pun langsung memperbarui seluruh aplikasi tanpa reload.

### 6.5 Arsitektur Header & Drawer Mobile (`< 1024px`)

Menggantikan bottom bar ikon-saja (Client) dan dropdown grid inline (Admin) dengan satu pola responsif yang terpadu:

- **Top Mobile Header (`h-14` / `56px`, sticky top):**
  - **Kiri:** Tombol Hamburger (`40×40px`, `aria-expanded`, `aria-controls`) + Brand Mark `"M"` + Judul konteks (Client: nama lokasi aktif atau `"Cinema Ticket"`; Admin: judul halaman + pill angka antrean jika > 0).
  - **Kanan:** Theme Toggle (`36×36px`) + Aksi ringkas (Client: tombol/avatar profil atau shortcut `Tiket`; Admin: tombol `Layar Pembeli` atau shortcut `Verifikasi`).
- **Slide-Over Left Navigation Drawer (`max-w-[85vw] w-[288px]`):**
  - Muncul dari **kiri** dengan animasi halus (`220ms cubic-bezier(0.16, 1, 0.3, 1)`), backdrop gelap semi-transparan (`rgba(5, 7, 12, 0.65)` + `backdrop-blur-[2px]`).
  - Memiliki struktur yang sama persis dengan Sidebar Desktop Expanded: grup menu lengkap berikon + berlabel teks, badge antrean FIFO, Theme Toggle, tautan `Panel Admin` (untuk admin di Client) / `Layar Pembeli` (di Admin), dan info profil / logout.
  - **Aksesibilitas wajib:** Focus berpindah ke tombol tutup/menu saat drawer dibuka, mendukung tombol `Escape`, klik backdrop menutup drawer, mengunci scroll `body` selama terbuka, dan mengembalikan fokus ke tombol hamburger saat ditutup.
- **Keuntungan Mobile:** Tidak ada lagi bottom bar 6 ikon yang menutup ruang vertikal layar, akses ke seluruh rute (termasuk Admin shortcut & Logout) selalu terlihat berlabel jelas, dan *zero horizontal overflow* pada viewport `360px–430px`.

---

## 7. Rekomendasi Perbaikan Halaman Inti (Input untuk Tiket #31–#37)

1. **Tiket #31 (Fondasi Tema & Primitif UI):**
   - Pasang inline script anti-FOUC di `resources/views/app.blade.php` membaca `localStorage.getItem('cinema-ticket:theme')` sebelum render (fallback ke `'dark'`, menulis `data-theme="dark"` atau `"light"` pada `<html>`, plus sinkronisasi `<meta name="theme-color">`).
   - Migrasi `resources/css/app.css` ke seluruh semantic tokens v2, muat `Plus Jakarta Sans`, `Inter`, dan `JetBrains Mono`, dan perbarui seluruh primitif `components/ui/*` (`Button`, `Badge`, `Card`, `Input`, `Select`, `Textarea`, `Tabs`, `Modal`, `Drawer`, `SplitPane`, `Skeleton`, `Stepper`, `FileUploader`) agar bebas dari nilai hex hard-coded.
2. **Tiket #32 (Shell & Sidebar Collapsible):**
   - Implementasikan `Sidebar` Client dan `AdminShell` sesuai §6 dengan state persistensi `localStorage`, tooltip collapsed bebas-klip, pengelompokan menu Admin, serta Mobile Top Header + Left Slide-Over Drawer.
   - Ubah `AppShell` agar memanfaatkan lebar layar secara ergonomis (mengganti bingkai kaku `max-w-[1040px]` dengan layout dashboard penuh/terstruktur yang bernapas hingga `1440px` tanpa *nested scrollbar* di laptop 768p).
3. **Tiket #33 (Client: Pilih Kursi, Katalog, Pencarian, Lokasi):**
   - Terapkan 4 status kursi v2 multi-sinyal di `SeatMap.tsx`, tingkatkan kontras layar bioskop & label baris (`R1–R7, VIP`), perbaiki poster fade di `MovieDetailPanel.tsx` ke `var(--bg-surface)`, perjelas pemilih Lokasi/Film/Tanggal/Jam di `BookingHome.tsx`, serta tambahkan *sticky mobile checkout bar*.
4. **Tiket #34 (Client: Pembayaran, E-Ticket, Auth & Settings):**
   - Hapus `lg:overflow-hidden` yang berisiko memotong konten di `BookingPayment.tsx`, gunakan `JetBrains Mono` + `tabular-nums` untuk kode booking, nomor rekening, dan countdown timer 15 menit; selaraskan QR/E-Ticket (`TicketShow.tsx`) agar kontras dan tetap mudah dipindai (kontainer QR berlatar terang `#FFFFFF` khusus area matrix agar scanner kamera tetap akurat di Dark Mode!); selaraskan `Login`, `Register`, `Settings` dengan tema Dark/Light + toggle.
5. **Tiket #35 & #36 (Seluruh Panel Admin):**
   - Refactor `Dashboard`, `movies/Index`, `venues/Index`, `showtimes/Index`, `payment-methods/Index`, dan `verifications/Index` + `Show` ke semantic tokens Dark/Light.
   - Pada `verifications/Index.tsx` & `VerificationInspector.tsx`, buat bar keputusan (*Setujui / Tolak*) selalu mudah dijangkau (sticky footer pada inspektor) dan gunakan bingkai netral gelap terkendali di sekitar gambar bukti bayar agar kontras inspeksi tetap akurat tanpa silau.
