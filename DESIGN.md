# DESIGN.md — Cinema Ticket Booking Dashboard

> Design system extracted from a reference screenshot ("Ford v Ferrari" seat-selection screen).
> Values are visual estimates (hex/px read from the image). Treat them as the source of truth for new work; refine only if a real design file contradicts them.

## 1. Design Intent

- **Product:** Web dashboard for buying cinema tickets (pick date → pick seats → checkout).
- **Mood:** Clean, airy, friendly, "soft UI". Lots of white, pale grays, very light shadows, rounded everything.
- **Principles:**
  1. **Neutral canvas, two accents.** UI is almost monochrome; color is reserved for *state and action* (blue = date/buyout, red = selected/primary CTA).
  2. **Soft depth, not borders.** Surfaces separate through tonal shifts and diffuse shadows; hairline borders only on small controls.
  3. **Tiny, quiet labels; large, bold values.** Secondary info is small and muted; key data (dates, titles, price) is bold and dark.
  4. **Generous radius and spacing.** Nothing is sharp; nothing is crowded.

## 2. Layout

Single rounded "app window" centered on a light gray page, split into three columns:

| Zone | Width (of ~1000px window) | Contents |
|---|---|---|
| Sidebar | ~88px fixed | Logo, vertical icon nav, user avatar at bottom |
| Main | flexible (~630px) | Header (time/venue + date), date picker, screen + seat map, seat legend |
| Detail panel | ~275px fixed | Poster, title, genre, synopsis, cast, checkout |

- Window: radius **28px**, white, large soft shadow (`0 30px 80px rgba(30,40,60,.12)`).
- Columns are divided by a 1px `#EEF0F2` line (sidebar | main | panel).
- Main column has two surfaces: white (header + date picker, legend) and `#F8F8F9` (seat map area).
- Main content padding: ~40px horizontal; panel padding: ~32px horizontal.
- Base spacing unit: **4px**. Common steps: 4, 8, 12, 16, 24, 32, 40.

## 3. Color Tokens

```css
:root {
  /* Surfaces */
  --bg-page:        #EEF0F3;  /* outer page, slight gradient to #F6F7F9 */
  --bg-window:      #FFFFFF;
  --bg-seatmap:     #F8F8F9;  /* seat area background */
  --bg-chip:        #F3F4F6;  /* inactive date chips, nav buttons */
  --bg-screen:      #EDEEF0;  /* cinema screen shape */

  /* Text */
  --text-primary:   #23262D;  /* titles, dates, values */
  --text-secondary: #6B7078;  /* body copy */
  --text-muted:     #A9ADB5;  /* captions, genres, subtitles */
  --text-faint:     #C9CCD2;  /* row labels (R1…R7, VIP) */
  --text-on-accent: #FFFFFF;

  /* Accents */
  --accent-red:     #E8402F;  /* primary action, selected seat, logo */
  --accent-red-glow:rgba(232,64,47,.35);
  --accent-blue:    #6DBFE6;  /* active date, buyout seats, location icon */

  /* Seat states */
  --seat-available: #E8E9EC;
  --seat-reserved:  #555A5F;
  --seat-buyout:    var(--accent-blue);
  --seat-selected:  var(--accent-red);

  /* Lines */
  --border-subtle:  #EEF0F2;
  --border-control: #E6E8EB;
}
```

**Usage rules**
- Red = *the one thing the user should act on or has chosen* (selected seat, checkout button, play button, logo). Never use red for errors in this system without a distinct treatment.
- Blue = *temporal/availability emphasis* (active date, buyout seats). Never mix blue and red in one control.
- Everything else stays in the gray ramp.

## 4. Typography

- **Family:** Geometric sans (looks like Gilroy / Circular). Use `"Gilroy", "Poppins", "Inter", system-ui, sans-serif`.
- Weights used: 400 (regular), 500 (medium), 700 (bold).

| Role | Size / line-height | Weight | Color |
|---|---|---|---|
| Header time + venue ("19:45, Prospect Mall") | 15 / 20 | 700 for time, 400 for venue | primary |
| Header date ("Monday, October, 13") | 15 / 20 | 700 weekday, 400 rest | primary |
| Header caption ("buy tickets online", "today is") | 10 / 14 | 400 | muted |
| Date chip number | 18 / 22 | 700 | primary (white if active) |
| Date chip weekday | 10 / 12 | 500 | secondary (white if active) |
| Movie title | 20 / 26 | 700 | primary |
| Genre line | 11 / 16 | 400 | muted |
| Synopsis | 12 / 19 | 400 | secondary |
| Section title ("Full Cast", "Total Checkout", "Seats Info") | 12 / 16 | 500 (first word bold-ish / second regular) | primary |
| Cast name | 8–9 / 11 | 700 | primary, centered |
| Row labels (R1…R7, VIP) | 8 / 10 | 500 | faint |
| Legend labels | 8 / 10, UPPERCASE, letter-spacing .04em | 500 | secondary |
| Checkout text | 12 / 16 | 500 | white |
| Checkout price | 14 / 18 | 700 | white |

Pattern: two-tone headings — emphasized first part in bold/dark, remainder in regular weight.

## 5. Shape, Elevation, Iconography

**Radius scale:** 4 (seats) · 8 (chips/badges) · 12 (nav buttons, date chips, arrows) · 14 (legend pill, CTA) · 28 (window).

**Shadows**
- Window: `0 30px 80px rgba(30,40,60,.12)`
- Floating badge (duration): `0 4px 12px rgba(30,40,60,.10)`
- Red elements (play button, checkout): `0 8px 20px var(--accent-red-glow)` — colored glow, offset down.
- Screen shape: soft shadow beneath `0 18px 30px rgba(30,40,60,.08)`.

**Icons:** Thin-to-medium line icons (~1.5px stroke, 20px), rounded caps, dark gray `#2B2E35`. Active nav icon is filled red. Last nav item (location) is a white glyph on a blue rounded tile.

## 6. Components

### 6.1 Sidebar
- 88px wide, white. Logo (red shield with white "M") at top, 32px.
- Nav buttons: 44×44, radius 12, bg `--bg-chip`, centered icon, 16px vertical gap.
- **Active:** red filled icon + 3px vertical red/gray indicator bar on the left edge of the button.
- Items (top→bottom): Tickets, Search, Movies/Reel, Settings, Location (blue tile).
- Bottom: user card 44×~80, radius 12, bg `--bg-chip`, a "···" menu above a 28px rounded avatar.

### 6.2 Header
- Two-column row. Left: time + venue with caption below. Right-aligned: weekday + date with "today is" caption.

### 6.3 Date Picker
- Horizontal row of 9 chips + prev/next arrow buttons.
- Chip: ~46×64, radius 12, bg `--bg-chip`, column layout: tiny dot (top, 4px, light) → date number → weekday.
- **Active chip:** bg `--accent-blue`, white text, dot becomes white. No border.
- Arrow buttons: ~32×64, white, 1px `--border-control`, radius 12, chevron icon.
- Gap between chips: ~8px.

### 6.4 Screen
- Trapezoid/perspective slab centered above seats (~440×36), bg `--bg-screen`, soft shadow below, slight top highlight. No text.

### 6.5 Seat Map
- Two blocks (left and right) of **9 seats each** separated by a center aisle (~32px). Each row is labeled at both outer edges (R1…R7).
- Seat: ~14×10 rounded rectangle (radius 4) with a thin 2px darker "base" bar directly under it (reads as seat + armrest). Horizontal gap ~7px, row pitch ~26px.
- Extra vertical gap between R2 and R3 (a walkway). Rows R1–R2 are slightly inset/narrower; R3–R7 span full width.
- **VIP row:** same pattern but seats are wide (~36×13), 4 per side, label "VIP" at both edges.
- **States** (color the seat body; base bar uses a darker shade of the same color):
  - Available → `--seat-available`
  - Reserved → `--seat-reserved`
  - Buyout → `--seat-buyout`
  - Selected → `--seat-selected`
- Interaction: hover/focus on available seat → slight darken + scale 1.1; click toggles selected. Reserved is non-interactive (`cursor: not-allowed`).
- Seat ID format shown in checkout: `R8-S5` (Row-Seat).

### 6.6 Seats Info (Legend)
- Section title "Seats **Info**" with a "···" overflow button on the right.
- Container: white pill, 1px `--border-control`, radius 14, ~40px tall, items evenly spaced.
- Each item: mini seat icon (≈16px) + uppercase 8px label (AVAILABLE, RESERVED, BUYOUT, SELECTED). Items separated by a tiny 4px diamond in light gray.

### 6.7 Movie Detail Panel
- **Poster:** full-bleed at top (~275×280), bottom edge fades into white with a gradient (`linear-gradient(to bottom, transparent, #fff 95%)`). Top corner follows window radius.
- **Duration badge:** floating pill over the poster fade, white, radius 8, red timer icon + "122 min" (10px, medium), soft shadow.
- **Title row:** Title (bold 20) left; play button right — 34×34, radius 10, bg `--accent-red`, white play triangle, red glow shadow.
- Genre line below title (muted, comma-separated).
- Synopsis: 12px, secondary, truncated with "…" after ~4 lines.

### 6.8 Full Cast
- Section title + "···" overflow.
- Horizontally scrolling cards (~56×92), bg `--bg-chip`, radius 12, centered 36px circular photo (radius 50%), name below in bold 8–9px, two lines max. The last card is clipped at the panel edge to hint at scroll.

### 6.9 Total Checkout
- Section title + "···".
- **CTA bar:** full-width, ~40px tall, radius 14, bg `--accent-red`, white text; left = `date / seat` (e.g. `23.10.19 / R8-S5`), right = price (`$ 60`, bold). Red glow shadow. Entire bar is the button.

## 7. Interaction & Motion

- Transitions 150–200ms `ease-out` on color, transform, shadow.
- Selecting a date: chip bg animates to blue; seat map re-renders with fade (150ms).
- Selecting a seat: seat color cross-fades to red with a 1.1 scale pulse; checkout bar updates seat label and total.
- Buttons: hover = slight lift (`translateY(-1px)`) and stronger shadow; active = no lift.
- Respect `prefers-reduced-motion`.

## 8. Responsive & Accessibility Guidance

- Desktop-first (≥1024px). Below that: collapse sidebar to a bottom nav, move the detail panel below the seat map, make the date picker horizontally scrollable.
- Seats must have an accessible name (`Row 4, Seat 6, available`) and not rely on color alone — add `aria-pressed` for selected and a patterned/icon cue for reserved.
- Muted text (`#A9ADB5`) on white is below WCAG AA — use only for non-essential captions; bump to `#8A8F98` for anything functional.
- White on blue (`#6DBFE6`) is low contrast; keep the active date number bold ≥18px or darken blue to `#3FA9D8` where text must be read.
- Focus ring: 2px `--accent-blue` outline with 2px offset on all interactive elements.

## 9. Do / Don't (for AI agents)

**Do**
- Reuse the tokens above; never invent new colors.
- Keep layouts on the 4px grid with large radii.
- Use red sparingly: one primary CTA per view.
- Render seats as SVG or CSS shapes (rounded rect + base bar), generated from data (`rows × seats`, with state map).
- Pair bold values with tiny muted captions.

**Don't**
- Don't add heavy borders, hard drop shadows, gradients on surfaces (except poster fade and page background), or dark mode unless asked.
- Don't use more than two accent colors.
- Don't use sharp corners or all-caps beyond the legend labels.
- Don't enlarge seat or label text to "fill" space; the compact, airy density is intentional.

## 10. Suggested Component Inventory

`AppShell`, `Sidebar`, `NavButton`, `Header`, `DatePicker`, `DateChip`, `ScreenGraphic`, `SeatMap`, `SeatRow`, `Seat`, `SeatLegend`, `MovieHero`, `DurationBadge`, `IconButton`, `CastList`, `CastCard`, `CheckoutBar`, `SectionTitle`.

### Example seat data shape

```ts
type SeatState = 'available' | 'reserved' | 'buyout' | 'selected';

interface Seat { id: string; row: string; number: number; state: SeatState; vip?: boolean }
interface Row  { label: string; left: Seat[]; right: Seat[] } // 9 + 9, aisle between
```