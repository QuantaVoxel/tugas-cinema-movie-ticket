# Cinema Ticket — Documentation Router

> **Repo status (current):** Fresh Laravel 13 + Inertia v3 + React 19 starter scaffold (`app/Models/User.php`, `resources/js/pages/welcome.tsx`, 3 starter migrations). File trees in `ARCHITECTURE.md` §3 are the **target blueprint**, not existing files.

## Canonical Decisions (Read First)

- **Role value:** `'customer'` (`UserRole::Customer`) and `'admin'` (`UserRole::Admin`) — never `'user'`.
- **Seat layout:** `R1` configurable `8+8` (inset, 132 total) or `9+9` (134 total); `R2–R7` `9+9` with walkway after `R2`; `VIP` (`R8`) `4+4` (8 wide seats).
- **Fonts:** Target UI uses `"Gilroy", "Poppins", "Inter", sans-serif` (`DESIGN.md`); starter `vite.config.ts`/`app.css` still ship `'Instrument Sans'` until updated.
- **Visual truth:** [`DESIGN.md`](../DESIGN.md) + [`ui-principt-reference.png`](./ui-principt-reference.png).

## Read Only What Your Task Needs

| Task | File & Line Range |
|---|---|
| UI tokens, layout, seat shapes, component inventory | [DESIGN.md](../DESIGN.md) (`L6-L205`) |
| Product scope, RBAC matrix, edge cases | [PRD.md](./PRD.md#L11-L184) |
| Module functional specs & acceptance criteria (`AC-01`..`AC-11`) | [PRD.md](./PRD.md#L185-L329) |
| Backend/frontend layer rules & target file tree | [ARCHITECTURE.md](./ARCHITECTURE.md#L11-L198) |
| KinoCheck API endpoints, HTTP 200 quirk, cache & field map | [ARCHITECTURE.md](./ARCHITECTURE.md#L199-L254) |
| Seat lock concurrency (`is_active`), hold timer & sequence | [ARCHITECTURE.md](./ARCHITECTURE.md#L255-L370) |
| Storage disks (`public` vs `local`), routes & Inertia TS props | [ARCHITECTURE.md](./ARCHITECTURE.md#L371-L527) |
| Security, audit logging & Pest test scenarios | [ARCHITECTURE.md](./ARCHITECTURE.md#L528-L560) |
| DB design rules, money minor units, timezones | [DATABASE_SCHEMA.md](./DATABASE_SCHEMA.md#L38-L59) |
| Table specs (`users`..`payments`) & re-bookability SQL | [DATABASE_SCHEMA.md](./DATABASE_SCHEMA.md#L60-L298) |
| PHP Enums, booking transitions, N+1-free queries, migrations | [DATABASE_SCHEMA.md](./DATABASE_SCHEMA.md#L299-L417) |
