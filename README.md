# 5_STACK · Good Things Delivered (Milestone 3)

Local delivery marketplace for Databases I (Team 49). The website talks to SQL Server through the
Milestone 2 stored procedures, functions and views, plus a few helpers of our own (`DATABASE/Team_49.sql`).

## Run it

1. **Database.** In SSMS (or with `sqlcmd -S <server> -E -C -i <file>`) run these three files **in this order**:
   1. `DATABASE/MS3_Database_Solution_1.sql` (the given database script)
   2. `DATABASE/seed_data.sql` (the given seed data)
   3. `DATABASE/Team_49.sql` (our helpers: the customer and admin pages need it)
2. **Settings.** Copy `.env.example` to `.env` and set `DB_SERVER` (your instance name in SSMS) and `DB_NAME`.
   - The website signs in to SQL Server with your **Windows login** by default.
   - For a SQL Server login, also set `DB_USER` and `DB_PASSWORD`.
   - You need *ODBC Driver 17 for SQL Server* (or change `DB_DRIVER`).
3. **Install and start** (in this folder):
   ```
   npm install
   npm start
   ```
4. Open **http://localhost:3000** (do not open an HTML file directly).

Seed Super Admin: `mona.hassan` / `Pass@001`.

## What is where

| Path | What it is |
|---|---|
| `server.js` | Express server: sessions, role checks, one endpoint per action, each calls a Milestone 2 procedure, function or view |
| `public/index.html` | Page shell |
| `public/css/app.css` | The 5_STACK design system |
| `public/js/core.js` | Server calls (`api`, `act`, `refresh`), message codes (Table 3.1), shared helpers |
| `public/js/admin.js` `partner.js` `rider.js` `customer.js` | The pages of each role and their buttons |
| `public/js/explorer.js` | Admin orders explorer (extra, not required by the spec) |
| `public/js/app.js` | Start page, login/register, navigation, start-up |
| `DATABASE/Team_49.sql` | Our own SQL helpers (the file to submit with the code) |

## Admin pages
Dashboard, Approvals, **Businesses** (every business profile of every zone, filter by status, type, zone, open a profile),
**Suspensions** (suspend an Active business, reinstate a Suspended one), Vouchers, Blacklist, Zones, Reports, Orders, Admins (Super Admin only).

Rules shown in the interface follow Milestone 2:
- A Zone Admin sees the profiles of all zones but can approve, reject or suspend only businesses of their zone (BR-3).
- The Blacklist list for a Zone Admin holds only customers with an address in their zone (BR-3). Only the admin who blacklisted a customer can lift it (BR-4).
- Only a Super Admin can reinstate businesses, create admins and zones, change fees and assign Zone Admins (BR-2).

## The flow of one action
button -> `act('/api/...')` -> server checks the session and ownership -> **stored procedure** -> return code ->
the page shows the message for that code (Table 3.1) -> `refresh()` reloads what this user may see.

## Rules that keep it safe
- The signed-in user lives in the server session. The browser never sends a user id.
- Passwords, emails and full card numbers never leave the server.
- Every text value is HTML-escaped on the server before it is sent.
- Wrong passwords are rate limited. Cross-site POSTs are rejected.

## Team workflow
Branch per task (`git checkout -b feature/...`), pull request into `main`, never commit `.env`.
