# 5_STACK · Good Things Delivered (Milestone 3)

Local delivery marketplace for Databases I. The website talks to SQL Server **only** through the
Milestone 2 stored procedures, functions and views. No business logic lives in the browser.

## Run it

1. **Database:** run `database/MS3_Database_Solution_1.sql`, then `database/seed_data.sql` (SSMS, or `sqlcmd -S <server> -E -C -i <file>`).
2. **Settings:** copy `.env.example` to `.env` and set `DB_SERVER` (your instance name from SSMS) and `DB_NAME`.
   You need the *ODBC Driver 17 for SQL Server* (or change `DB_DRIVER`).
3. **Install and start** (in this folder):
   ```
   npm install
   npm start
   ```
4. Open **http://localhost:3000** (do not open the HTML file directly).

Seed Super Admin: `mona.hassan` / `Pass@001`.

## How it is organised

| Path | What it is |
|---|---|
| `server.js` | Express server: sessions, role checks, one endpoint per action, each calls a Milestone 2 procedure |
| `public/index.html` | Page shell |
| `public/css/app.css` | The 5_STACK design system |
| `public/js/core.js` | Server calls (`api`, `act`, `refresh`), message codes, shared helpers |
| `public/js/admin.js` `partner.js` `rider.js` `customer.js` | The pages of each role and their buttons |
| `public/js/explorer.js` | Admin orders explorer (charts, filters, drawer) |
| `public/js/app.js` | Start page, login/register, navigation, start-up |

### The flow of one action
button → `act('/api/...')` → server checks the session and ownership → **stored procedure** → return code →
the page shows the message for that code (Table 3.1) → `refresh()` reloads only what this user may see.

### Rules that keep it safe
- The signed-in user lives in the server session. The browser never sends a user id.
- `/api/state` returns only the rows the role may see. Passwords, emails and full card numbers never leave the server.
- Every text value is HTML-escaped on the server before it is sent.
- Wrong passwords are rate limited. Cross-site POSTs are rejected.

## Team workflow
Branch per task (`git checkout -b feature/...`), pull request into `main`, never commit `.env`.
