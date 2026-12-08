# DESIGN.md — Cinema Ticket Design System v2 (Dark-Default + Light)

> **Status:** Sumber Kebenaran Resmi (Design System v2) — Menggantikan spesifikasi v1 Light-only.  
> **Dasar Riset:** [`docs/UI_UX_RESEARCH.md`](./docs/UI_UX_RESEARCH.md) (Audit UX, Heuristik Nielsen, & Verifikasi Matematis WCAG 2.1 AA).  
> **Tema Default:** **Dark Mode** (`Cinematic Obsidian Slate`) dengan toggle persisten ke **Light Mode** (`Matinee Daylight`).

---

## 1. Design Intent & Prinsip Inti

- **Produk:** Platform pemesanan tiket bioskop & backoffice operasional (pilih lokasi → pilih film & jadwal → pilih kursi → checkout & verifikasi manual → e-ticket).
- **Karakter Visual:** Ruang proyeksi sinematik modern — gelap yang tenang tanpa *pure-black glare* (`#0B0E14`, bukan `#000000`) di Dark Mode, dan terang bersih terstruktur (`#FFFFFF` / `#ECEFF5`) di Light Mode.
- **Lima Prinsip Utama:**
  1. **Satu Sistem Token Semantik:** Komponen dilarang keras memakai nilai warna hex statis (`#FFFFFF`, `#23262D`, dll.). Seluruh permukaan, teks, border, status, dan kursi membaca CSS custom properties (`var(--...)`) yang otomatis beradaptasi antara Dark (`[data-theme="dark"]`) dan Light (`[data-theme="light"]`).
  2. **Dua Aksen Bermakna (Crimson & Cerulean):** **Cinema Crimson** (`--accent-primary`) dikhususkan untuk tindakan utama & kursi terpilih (`SELECTED`); **Projector Cerulean** (`--accent-secondary`) dikhususkan untuk status aktif temporal, tanggal aktif, dan kursi lunas (`BUYOUT`). Jangan mencampur keduanya dalam satu kontrol.
  3. **Elevasi Tonal + Hairline, Bukan Shadow Berat:** Di Dark Mode, hierarki permukaan dibangun lewat tingkat kecerahan slate bertahap dan garis `1px` `--border-subtle`. Shadow hanya dipakai ringan untuk layer mengambang (modal, drawer, popover, CTA glow).
  4. **Status Multi-Sinyal (WCAG 2.1 AA):** Tidak ada status yang bergantung pada warna saja. Teks normal memenuhi kontras **≥ 4,5:1**, komponen UI & 4 status kursi memenuhi **≥ 3,0:1** disertai bentuk/simbol pembeda.
  5. **Kejelasan Navigasi Tanpa Mengorbankan Ruang:** Sidebar Admin & Client memakai **ikon + label teks** secara default dan dapat **dilipat (*collapsible*)** di desktop serta berubah menjadi **drawer geser** yang rapi di mobile.

---

## 2. Sistem Tema & Mekanisme Anti-FOUC

- **Default Theme:** `'dark'` (jika belum ada preferensi tersimpan di browser).
- **Storage Key:** `cinema-ticket:theme` dengan nilai `'dark' | 'light'`.
- **Atribut Root:** `<html data-theme="dark">` (atau `"light"`) + CSS `color-scheme: dark` / `light`.
- **Anti-FOUC Inline Script (`resources/views/app.blade.php` di `<head>` sebelum Vite):**
  ```html
  <script>
    (function () {
      try {
        var key = 'cinema-ticket:theme';
        var stored = localStorage.getItem(key);
        var theme = stored === 'light' || stored === 'dark' ? stored : 'dark';
        document.documentElement.setAttribute('data-theme', theme);
        document.documentElement.style.colorScheme = theme;
        var meta = document.querySelector('meta[name="theme-color"]');
        if (meta) meta.setAttribute('content', theme === 'dark' ? '#0B0E14' : '#ECEFF5');
      } catch (e) {
        document.documentElement.setAttribute('data-theme', 'dark');
        document.documentElement.style.colorScheme = 'dark';
      }
    })();
  </script>
  ```
- **Sinkronisasi Runtime:** Hook `useTheme()` / `ThemeProvider` memperbarui `data-theme`, `colorScheme`, `localStorage`, dan `<meta name="theme-color">` secara instan saat pengguna menekan Theme Toggle di Client, Admin, Auth, maupun Settings.

---

## 3. Semantic CSS Tokens (Dark Default & Light)

### 3.1 Definisi Token di `resources/css/app.css`

```css
:root,
[data-theme='dark'] {
  color-scheme: dark;

  /* Surfaces (Tonal Elevation) */
  --bg-canvas:            #0B0E14;  /* outer viewport / page */
  --bg-surface:           #121621;  /* main shell, cards, panels */
  --bg-elevated:          #181E2C;  /* raised cards, popovers, tooltips, sticky headers */
  --bg-subtle:            #1F2738;  /* chips, inactive buttons, secondary tiles */
  --bg-seatmap:           #0E121B;  /* recessed auditorium seat floor */
  --bg-screen:            #232B3D;  /* cinema screen graphic */
  --bg-overlay:           rgba(5, 7, 12, 0.72);

  /* Text */
  --text-primary:         #F3F6FA;  /* 16.67:1 on --bg-surface */
  --text-secondary:       #B6C1D4;  /* 9.95:1 on --bg-surface */
  --text-muted:           #8E99B2;  /* 6.32:1 on --bg-surface; 5.23:1 on --bg-subtle */
  --text-faint:           #77839E;  /* 4.93:1 on --bg-seatmap (R1..VIP labels) */
  --text-on-accent:       #FFFFFF;  /* 4.90:1 on primary; 5.01:1 on secondary */
  --text-on-bright-info:  #07131E;  /* 8.75:1 on #38BDF8 */

  /* Borders */
  --border-subtle:        #232B3E;  /* structural dividers */
  --border-control:       #566482;  /* 3.05:1 on --bg-surface (inputs, outline controls) */
  --border-control-hover: #6D7DA0;

  /* Brand & Functional Accents */
  --accent-primary:       #D43227;  /* Cinema Crimson CTA fill */
  --accent-primary-hover: #BD291F;
  --accent-primary-ink:   #FF7369;  /* 6.80:1 on --bg-surface (text/icons) */
  --accent-primary-soft:  rgba(212, 50, 39, 0.16);
  --accent-primary-glow:  rgba(212, 50, 39, 0.34);

  --accent-secondary:       #0275B2; /* Projector Cerulean fill with white text */
  --accent-secondary-hover: #026398;
  --accent-secondary-ink:   #38BDF8; /* 8.43:1 on --bg-surface */
  --accent-secondary-soft:  rgba(56, 189, 248, 0.15);
  --accent-secondary-glow:  rgba(56, 189, 248, 0.28);

  --focus-ring:           #38BDF8;

  /* Semantic Statuses */
  --status-success-bg:     #102A24;
  --status-success-border: rgba(52, 211, 153, 0.32);
  --status-success-text:   #34D399; /* 7.92:1 */

  --status-warning-bg:     #2B2110;
  --status-warning-border: rgba(251, 191, 36, 0.32);
  --status-warning-text:   #FBBF24; /* 9.47:1 */

  --status-danger-bg:      #2F1519;
  --status-danger-border:  rgba(251, 113, 133, 0.34);
  --status-danger-text:    #FB7185; /* 6.28:1 */

  --status-info-bg:        #102536;
  --status-info-border:    rgba(56, 189, 248, 0.32);
  --status-info-text:      #38BDF8; /* 7.32:1 */

  /* Seat States (on --bg-seatmap #0E121B) */
  --seat-available-fill:   #1C2333;
  --seat-available-border: #667596; /* 4.06:1 */
  --seat-available-base:   #4B5875;
  --seat-available-hover:  #252F45;

  --seat-reserved-fill:    #2D3548;
  --seat-reserved-border:  #5D6987; /* 3.42:1 */
  --seat-reserved-base:    #222938;
  --seat-reserved-icon:    #CBD4E6; /* 8.22:1 on fill */

  --seat-buyout-fill:      #29A8DF; /* 6.92:1 */
  --seat-buyout-base:      #1B82B0;
  --seat-buyout-icon:      #07131E;

  --seat-selected-fill:    #E13B30; /* 4.34:1 */
  --seat-selected-base:    #A8241C;
  --seat-selected-ring:    #FF8A80;
  --seat-selected-icon:    #FFFFFF;

  /* Elevation Shadows */
  --shadow-shell:          0 24px 64px rgba(2, 4, 10, 0.55);
  --shadow-card:           0 4px 16px rgba(2, 4, 10, 0.30);
  --shadow-elevated:       0 16px 40px rgba(2, 4, 10, 0.52);
  --shadow-primary-glow:   0 8px 22px var(--accent-primary-glow);
  --shadow-screen:         0 14px 28px rgba(2, 4, 10, 0.45);
}

[data-theme='light'] {
  color-scheme: light;

  /* Surfaces */
  --bg-canvas:            #ECEFF5;
  --bg-surface:           #FFFFFF;
  --bg-elevated:          #F6F8FB;
  --bg-subtle:            #E9EDF4;
  --bg-seatmap:           #F2F5FA;
  --bg-screen:            #DCE2EE;
  --bg-overlay:           rgba(20, 24, 33, 0.45);

  /* Text */
  --text-primary:         #141821;  /* 17.76:1 on --bg-surface */
  --text-secondary:       #465064;  /* 8.10:1 on --bg-surface */
  --text-muted:           #616C80;  /* 5.30:1 on --bg-surface; 4.51:1 on --bg-subtle */
  --text-faint:           #626E84;  /* 4.71:1 on --bg-seatmap */
  --text-on-accent:       #FFFFFF;  /* 5.52:1 on primary; 5.14:1 on secondary */
  --text-on-bright-info:  #FFFFFF;

  /* Borders */
  --border-subtle:        #E1E5EE;
  --border-control:       #8792A8;  /* 3.13:1 on --bg-surface */
  --border-control-hover: #647088;

  /* Brand & Functional Accents */
  --accent-primary:       #C82A1F;
  --accent-primary-hover: #B22319;
  --accent-primary-ink:   #C4261B;  /* 5.77:1 on --bg-surface */
  --accent-primary-soft:  rgba(200, 42, 31, 0.10);
  --accent-primary-glow:  rgba(200, 42, 31, 0.28);

  --accent-secondary:       #0273B0;
  --accent-secondary-hover: #025E90;
  --accent-secondary-ink:   #0369A1; /* 5.93:1 on --bg-surface */
  --accent-secondary-soft:  rgba(2, 115, 176, 0.10);
  --accent-secondary-glow:  rgba(2, 115, 176, 0.24);

  --focus-ring:           #0284C7;

  /* Semantic Statuses */
  --status-success-bg:     #ECFDF5;
  --status-success-border: #A7F3D0;
  --status-success-text:   #047857; /* 5.21:1 */

  --status-warning-bg:     #FFFBEB;
  --status-warning-border: #FDE68A;
  --status-warning-text:   #B45309; /* 4.84:1 */

  --status-danger-bg:      #FEF2F2;
  --status-danger-border:  #FECACA;
  --status-danger-text:    #B91C1C; /* 5.91:1 */

  --status-info-bg:        #EFF8FF;
  --status-info-border:    #BAE6FD;
  --status-info-text:      #0369A1; /* 5.52:1 */

  /* Seat States (on --bg-seatmap #F2F5FA) */
  --seat-available-fill:   #FFFFFF;
  --seat-available-border: #727E96; /* 3.74:1 */
  --seat-available-base:   #9AA5BA;
  --seat-available-hover:  #E9EDF4;

  --seat-reserved-fill:    #525C70; /* 6.15:1 */
  --seat-reserved-border:  #404959;
  --seat-reserved-base:    #38404F;
  --seat-reserved-icon:    #FFFFFF; /* 6.72:1 on fill */

  --seat-buyout-fill:      #0284C7; /* 3.75:1 */
  --seat-buyout-base:      #036294;
  --seat-buyout-icon:      #FFFFFF;

  --seat-selected-fill:    #C82A1F; /* 5.05:1 */
  --seat-selected-base:    #941C14;
  --seat-selected-ring:    #FCA5A5;
  --seat-selected-icon:    #FFFFFF;

  /* Elevation Shadows */
  --shadow-shell:          0 24px 64px rgba(20, 24, 33, 0.08);
  --shadow-card:           0 4px 16px rgba(20, 24, 33, 0.05);
  --shadow-elevated:       0 16px 40px rgba(20, 24, 33, 0.12);
  --shadow-primary-glow:   0 8px 20px var(--accent-primary-glow);
  --shadow-screen:         0 14px 24px rgba(20, 24, 33, 0.08);
}
```

### 3.2 Tailwind v4 `@theme` Mapping

```css
@theme {
  --font-display: 'Plus Jakarta Sans', 'Inter', system-ui, sans-serif;
  --font-sans:    'Inter', system-ui, sans-serif, 'Apple Color Emoji', 'Segoe UI Emoji';
  --font-mono:    'JetBrains Mono', ui-monospace, SFMono-Regular, monospace;
}
```

Gunakan token di komponen melalui arbitrary CSS variable Tailwind (`bg-[var(--bg-surface)]`, `text-[var(--text-primary)]`, `border-[var(--border-subtle)]`) atau utility class terstruktur di `app.css`.

---

## 4. Tipografi & Aturan Penulisan

- **Font Stacks (dimuat di `resources/views/app.blade.php`):**
  - `--font-display`: `Plus Jakarta Sans` (`500, 600, 700, 800`) untuk judul halaman, judul film, angka KPI, chip tanggal.
  - `--font-sans`: `Inter` (`400, 500, 600, 700`) untuk body copy, navigasi, form, dan tabel.
  - `--font-mono`: `JetBrains Mono` (`500, 600`) untuk kode booking, kode kursi (`R8-S5`), countdown timer, dan nominal terformat dengan `tabular-nums`.

| Peran Tipografi | Size / Line-Height | Font & Weight | Tracking | Warna Token |
|---|---|---|---|---|
| Page / Modal Title (`h1`) | `20px–24px / 28px` | Display `700` | `-0.02em` | `--text-primary` |
| Movie Hero Title | `20px / 26px` | Display `700` | `-0.015em` | `--text-primary` |
| KPI Metric Value | `24px–28px / 32px` | Display `700` + `tabular-nums` | `-0.02em` | `--text-primary` |
| Section / Card Title | `14px–15px / 20px` | Display `600`–`700` | `-0.01em` | `--text-primary` |
| Body / Table Cell / Input | `13px–14px / 20px` | Sans `400`–`500` | `0` | `--text-primary` / `--text-secondary` |
| Sidebar Nav Label | `13px / 18px` | Sans `500` (aktif `600`) | `0` | `--text-secondary` / `--text-primary` |
| Sidebar Group Label | `11px / 14px` | Sans `600` (Sentence case atau Title Case, bukan all-caps lebar) | `0.02em` | `--text-muted` |
| Helper / Metadata / Caption | `11px–12px / 16px` | Sans `400`–`500` | `0` | `--text-muted` |
| Seat Row Label (`R1–R7, VIP`) | `10px / 12px` | Mono `600` | `0.02em` | `--text-faint` |
| Seat Legend Label | `10px / 12px` | Sans `600`, uppercase | `0.05em` | `--text-secondary` |
| Booking Code / Timer / Price | `12px–14px / 18px` | Mono `600` + `tabular-nums` | `0` | `--text-primary` |

- **Aturan Copywriting UI:**
  - Gunakan **Bahasa Indonesia** yang jelas dan ringkas di seluruh UI (`"Pesan Tiket"`, `"Tiket Saya"`, `"Keterangan Kursi"`, `"Pemeran Film"`, `"Total Pembayaran"`, `"Hari ini"`).
  - Gunakan **Sentence case** untuk label tombol dan subjudul; pertahankan istilah teknis singkat bila baku (`BUYOUT`, `AVAILABLE`, `RESERVED`, `SELECTED`, `FIFO`, `QRIS`, `VIP`).
  - Tombol aksi memakai kata kerja aktif spesifik (`"Simpan Perubahan"`, `"Setujui Pembayaran"`, `"Unggah Bukti Bayar"`).

---

## 5. Skala Spasi, Radius, & Elevasi

- **Grid Spasi Dasar:** **4px** (`4, 8, 12, 16, 20, 24, 32, 40px`).
- **Radius Scale:**
  - `4px`: Kursi standar & VIP (`rounded-[4px]`)
  - `8px`: Badge, tag genre, tombol ikon kecil (`rounded-[8px]`)
  - `10px`: Chip jam tayang, tab segmented item, tombol kecil (`rounded-[10px]`)
  - `12px`: Nav item sidebar, input kontrol, date chip, tombol standar (`rounded-[12px]`)
  - `16px`: Kartu kecil, popover tooltip/menu, preview box (`rounded-[16px]`)
  - `20px`: Card utama, split pane, drawer desktop (`rounded-[20px]`)
  - `24px`: Shell aplikasi & modal besar (`rounded-[24px]`)
- **Elevasi Permukaan:**
  - **Level 0 (Kanvas):** `--bg-canvas`
  - **Level 1 (Shell / Kartu Dasar):** `--bg-surface` + `1px solid var(--border-subtle)` + `--shadow-card`
  - **Level 2 (Area Resesif Peta Kursi):** `--bg-seatmap` + `1px solid var(--border-subtle)`
  - **Level 3 (Mengambang / Interaktif Terangkat):** `--bg-elevated` + `1px solid var(--border-control)` + `--shadow-elevated` (Tooltip, Dropdown, Modal, Drawer)

---

## 6. Pola Shell & Sidebar Collapsible (Client & Admin)

### 6.1 Layout Shell Desktop & Mobile

- **Client (`AppShell`):**
  - Pada desktop (`lg:` ≥ 1024px), shell membentang ergonomis dengan `max-w-[1440px]` (`min-h-[calc(100vh-2rem)]` pada mode padded atau `min-h-screen` full-bleed di mobile/tablet), terdiri dari **Collapsible Sidebar** + **Main Workspace** + **Detail Panel** opsional (`300px–320px` di layar `xl:`, `276px` di `lg:`).
  - Hindari `overflow-hidden` kaku pada halaman form/pembayaran (`BookingPayment`) agar konten tidak terpotong di layar 720p–768p.
- **Admin (`AdminShell`):**
  - Kontainer `max-w-[1440px]` (`wide` / `full`), terdiri dari **Collapsible Admin Sidebar** + **Main Workspace** (`header` judul & aksi + `toolbar` opsional + area konten fleksibel).

### 6.2 Dimensi & State Collapsible Sidebar

| Aspek | Client (`Sidebar.tsx`) | Admin (`AdminShell.tsx`) |
|---|---|---|
| **Expanded Width (`lg+`)** | **`240px`** | **`256px`** |
| **Collapsed Width (`lg+`)** | **`72px`** | **`72px`** |
| **Storage Key** | `cinema-ticket:sidebar:client` | `cinema-ticket:sidebar:admin` |
| **Header Sidebar** | Logo `"M"` + `"Cinema Ticket"` + tombol Collapse/Expand (`32×32px`) | Logo `"M"` + `"Cinema Admin"` + subtitle `"Operasional"` + tombol Collapse/Expand (`32×32px`) |
| **Indikator Item Aktif** | Latar `--accent-primary-soft`, teks `--text-primary` (`font-semibold`), ikon `--accent-primary-ink`, dan bar vertikal `3px` `--accent-primary` di sisi kiri | Sama; item *Verifikasi* juga menampilkan badge jumlah antrean `--accent-primary` (jika > 0) |
| **Pengelompokan Menu** | **Utama:** Pesan Tiket, Film, Pencarian, Lokasi Bioskop, Tiket Saya<br>**Akun (bawah):** Panel Admin *(hanya jika `role === 'admin'`)*, Pengaturan | **Operasional:** Dashboard, Verifikasi *(+ badge FIFO)*<br>**Katalog & Jadwal:** Film, Lokasi & Studio, Jadwal Tayang<br>**Keuangan:** Metode Bayar |
| **Footer Sidebar** | Theme Toggle (`Gelap / Terang`) + Kartu Profil / Tombol Masuk | Theme Toggle (`Gelap / Terang`) + Tautan `"Layar Pembeli"` + Kartu Profil Admin |

### 6.3 Perilaku Tooltip Saat Collapsed

- Aktif **hanya** saat `collapsed === true` pada desktop (`lg+`).
- Muncul di sisi kanan item (`left-[calc(100%+10px)]`) pada `:hover` (delay `100ms`) dan `:focus-visible` (`0ms`).
- `<aside>` tidak boleh memotong overflow horizontal sehingga tooltip `z-50` selalu utuh.
- Tampilan tooltip: `--bg-elevated`, border `1px solid var(--border-control)`, radius `10px`, `--shadow-elevated`, teks `12px` `--text-primary`, opsional pill angka antrean di samping label.
- Saat `collapsed === true`, setiap item dengan notifikasi (mis. *Verifikasi* saat `pendingVerificationsCount > 0`) menampilkan **badge dot / counter mini** di pojok kanan atas ikon `44×44px`.

### 6.4 Mobile Header & Left Navigation Drawer (`< 1024px`)

- **Top Sticky Header (`h-14` / `56px`):**
  - Latar `--bg-surface/95` + `backdrop-blur-md` + border bawah `--border-subtle`.
  - **Kiri:** Tombol Hamburger (`40×40px`, `aria-label="Buka menu navigasi"`) + Logo `"M"` + Label konteks (Client: nama lokasi aktif / `"Cinema Ticket"`; Admin: judul halaman + pill antrean jika > 0).
  - **Kanan:** Tombol Theme Toggle (`36×36px`) + Shortcut kontekstual (Client: Avatar/Masuk atau Tiket; Admin: `"Layar Pembeli"`).
- **Slide-Over Left Drawer (`w-[288px] max-w-[85vw]`):**
  - Backdrop `--bg-overlay` + `backdrop-blur-[2px]`.
  - Menyajikan struktur menu lengkap **berikon + berlabel teks** identik dengan desktop expanded, Theme Toggle, switch peran (`Panel Admin` / `Layar Pembeli`), dan profil/logout.
  - Wajib mendukung: kunci scroll `body`, tutup lewat `Escape` & klik backdrop, fokus awal pada tombol tutup/drawer, dan pengembalian fokus ke tombol hamburger saat ditutup.

---

## 7. Spesifikasi Komponen Inti

### 7.1 Seat Map & 4 Status Kursi (`SeatMap.tsx`)

- **Tata Letak:**
  - `R1`: `8+8` (inset) atau `9+9` sesuai studio; `R2–R7`: `9+9` dengan lorong tengah (~`28–32px`) dan walkway vertikal setelah `R2`; `VIP` (`R8`): `4+4` kursi lebar (`34–38px`).
  - Bungkus peta kursi dalam area aman scroll horizontal pada layar sangat sempit (`< 380px`) sehingga tidak pernah menyebabkan page overflow.
  - Label baris (`R1–R7, VIP`) di kiri & kanan memakai `--text-faint` (`10px`, Mono `600`, kontras ≥ `4,7:1`).
- **4 Status Kursi (Warna + Bentuk + Simbol):**
  1. `AVAILABLE`: Border `1.5px` `--seat-available-border`, fill `--seat-available-fill`, base bar `--seat-available-base`, tanpa ikon tengah. Hover: `--seat-available-hover` + `scale(1.08)`.
  2. `RESERVED`: Fill `--seat-reserved-fill`, border muted `--seat-reserved-border`, base `--seat-reserved-base`, **ikon silang `×` (`--seat-reserved-icon`)** di tengah, `disabled` + `cursor-not-allowed`.
  3. `BUYOUT`: Fill `--seat-buyout-fill`, base `--seat-buyout-base`, **ikon titik solid / kunci mini (`--seat-buyout-icon`)** di tengah agar jelas terbedakan dari `SELECTED` bagi penderita buta warna, `disabled` + `cursor-not-allowed`.
  4. `SELECTED`: Fill `--seat-selected-fill`, base `--seat-selected-base`, **outer ring `2px` `--seat-selected-ring`** + `scale(1.08)` + **ikon centang `✓` / dot aktif putih (`--seat-selected-icon`)**, `aria-pressed="true"`.
- **Screen Graphic (`ScreenGraphic.tsx`):**
  - Trapezoid melengkung halus memakai `--bg-screen` dengan garis highlight atas `rgba(255,255,255,0.22)` (Dark) / `rgba(255,255,255,0.85)` (Light) dan label kecil `"LAYAR BIOSKOP"` (`10px`, `--text-muted`) di bawah lengkungan.
- **Sticky Mobile Checkout Bar (`BookingHome` `<1024px`):**
  - Muncul otomatis saat `selectedSeats.length > 0`, menempel di bawah viewport (`z-30`, `--bg-elevated`, border atas `--border-subtle`, `--shadow-elevated`), berisi ringkasan kursi + total harga `tabular-nums` + tombol `"Checkout"`.

### 7.2 Movie Detail Panel & Poster Fade (`MovieDetailPanel.tsx`)

- **Poster Fade:** Gradien bawah wajib mengarah ke `var(--bg-surface)` (`linear-gradient(to bottom, transparent 0%, var(--bg-surface) 96%)`) agar menyatu sempurna di Dark Mode maupun Light Mode.
- **Duration Badge:** Mengambang di kiri bawah poster dengan `--bg-elevated`, border `--border-subtle`, ikon jam `--accent-primary-ink`, teks `--text-primary`.
- **Play Trailer Button:** `36×36px`, radius `10px`, `--accent-primary` + `--shadow-primary-glow` saat tersedia; `--bg-subtle` + `--text-muted` saat tidak tersedia.
- **Checkout Bar:** Full-width, min-height `44px`, radius `12px–14px`, `--accent-primary`, teks `#FFFFFF` (`4,90:1+`), harga `tabular-nums`.

### 7.3 Date Picker & Showtime Chips (`DatePicker.tsx`)

- **Date Chip (`48×64px`, radius `12px`):**
  - Inaktif: `--bg-subtle`, teks `--text-primary` / `--text-secondary`, dot jadwal `--accent-secondary-ink` (jika ada jadwal) atau `--border-control` (kosong).
  - Aktif: `--accent-secondary` (`#0275B2` Dark / `#0273B0` Light), teks `#FFFFFF` (**> 5,0:1**), dot putih, `--shadow-elevated`.
- **Jam Tayang Chips:**
  - Inaktif: `--bg-surface`, border `1px solid var(--border-subtle)`, hover `--bg-elevated`.
  - Aktif: `--accent-secondary-soft`, border `1.5px solid var(--accent-secondary-ink)`, teks `--text-primary` + studio pill kontras.

### 7.4 Primitif UI (`resources/js/components/ui/*`)

- **Button:**
  - `primary`: `--accent-primary` + `#FFFFFF` + `--shadow-primary-glow`
  - `secondary`: `--bg-subtle` + `--text-primary`
  - `outline`: `--bg-surface` + border `1px solid var(--border-control)` + `--text-primary`
  - `accent`: `--accent-secondary` + `#FFFFFF`
  - `ghost`: transparan + `--text-secondary`, hover `--bg-subtle` + `--text-primary`
- **Badge:** Memakai pasangan `--status-{success|warning|danger|info}-{bg|border|text}` plus `neutral` (`--bg-subtle` + `--text-primary`) dan `muted` (`--bg-elevated` + `--text-secondary`).
- **Card / SplitPane / Modal / Drawer:** Permukaan `--bg-surface` (atau `--bg-elevated` untuk modal/drawer), border `1px solid var(--border-subtle)`, header/footer `--bg-elevated` atau `--bg-surface`, backdrop `--bg-overlay`.
- **Input / Select / Textarea:** Latar `--bg-surface` (Dark: `--bg-elevated` atau `#151A27` agar kontras dengan kartu), border `1px solid var(--border-control)` (`≥ 3,0:1`), placeholder `--text-muted`, fokus `outline: 2px solid var(--focus-ring); outline-offset: 2px`.

### 7.5 E-Ticket, Pembayaran, & Verifikasi Admin

- **QR / Matrix E-Ticket (`TicketShow.tsx`):** Area matrix barcode/QR wajib memiliki bantalan latar putih bersih (`#FFFFFF` dengan padding `10px–12px`, `rounded-[12px]`) bahkan saat Dark Mode aktif, sehingga tetap dapat dipindai dengan andal oleh pemindai optik petugas bioskop.
- **Inspektor Verifikasi (`VerificationInspector.tsx`):**
  - Pratinjau bukti bayar diletakkan di kontainer netral gelap (`--bg-seatmap`) dengan zoom/lightbox yang kontras.
  - Tombol keputusan (**Setujui & Terbitkan E-Ticket** / **Tolak Pesanan**) berada pada footer/bar aksi yang mudah dijangkau (sticky pada desktop split-pane & mobile) dengan perbandingan nominal tagihan vs nominal bukti memakai `tabular-nums`.

---

## 8. Interaksi, Motion, & Aksesibilitas

- **Transisi Standar:** `150ms–200ms cubic-bezier(0.2, 0, 0, 1)` pada warna, border, lebar sidebar, dan transform mikro.
- **Focus Ring Global:** `2px solid var(--focus-ring)` dengan `outline-offset: 2px` pada seluruh elemen interaktif (`a`, `button`, `input`, `select`, `textarea`, kursi).
- **Reduced Motion:** Wajib mempertahankan blok `@media (prefers-reduced-motion: reduce)` di `resources/css/app.css`.
- **Hit Target Minimum:** Tombol aksi utama, toggle tema, hamburger, dan nav item minimal `36×36px`–`44×44px`; kursi di mobile dilindungi jarak aman agar tidak mudah salah ketuk.

---

## 9. Do / Don't (Untuk Developer & Agen AI)

**Do**
- Selalu gunakan semantic CSS variables (`var(--bg-surface)`, `var(--text-primary)`, dll.) di semua komponen Client, Admin, Auth, dan Settings.
- Uji keterbacaan teks, input, badge, dan 4 status kursi di **kedua mode (Dark default & Light)**.
- Gunakan `font-mono tabular-nums` untuk harga, kode booking, kode kursi, dan timer hitung mundur.
- Pastikan tooltip collapsed bebas dari pemotongan `overflow-hidden` dan aktif lewat `:hover` maupun `:focus-visible`.

**Don't**
- Jangan gunakan `#000000` murni untuk background atau `#FFFFFF` murni untuk teks paragraf panjang di Dark Mode.
- Jangan menulis kelas Tailwind hex mentah (`bg-white`, `text-[#23262D]`, `border-[#EEF0F2]`) pada komponen UI.
- Jangan mengandalkan atribut HTML `title` sebagai pengganti tooltip sidebar saat collapsed.
- Jangan memakai warna saja untuk membedakan `AVAILABLE`, `RESERVED`, `BUYOUT`, dan `SELECTED`.

---

## 10. Inventaris Komponen & Kontrak Data Kursi

- **Shell & Theme:** `ThemeProvider` / `useTheme`, `ThemeToggle`, `AppShell`, `Sidebar`, `MobileNavDrawer`, `AdminShell`
- **Cinema Booking:** `Header`, `DatePicker`, `DateChip`, `ScreenGraphic`, `SeatMap`, `SeatRow`, `Seat`, `SeatLegend`, `MovieDetailPanel`, `MovieHero`, `DurationBadge`, `CastList`, `CastCard`, `CheckoutBar`, `StickyMobileCheckoutBar`, `TrailerModal`
- **UI Primitives:** `Button`, `Badge`, `Card`, `Input`, `Textarea`, `Select`, `Tabs`, `TabPanel`, `Modal`, `Drawer`, `SplitPane`, `Skeleton`, `Stepper`, `FileUploader`

```ts
export type ThemeMode = 'dark' | 'light';
export type SeatState = 'available' | 'reserved' | 'buyout' | 'selected';

export interface SeatItem {
  id: string;        // e.g. 'R8-S5'
  seat_id: number;
  row: string;
  number: number;
  state: SeatState;
  price: number;
  vip?: boolean;
}

export interface SeatRow {
  row_code: string;
  label: string;
  is_inset?: boolean;
  is_vip?: boolean;
  has_walkway_after?: boolean;
  left: SeatItem[];
  right: SeatItem[];
}
```
