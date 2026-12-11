# Office Carpool

A small, mobile-first web app for one driver and a few colleagues who share a daily ride to the office.

- **Driver:** Tata Curvv EV (4 passenger seats)
- **Route:** Madhapur (pickup at ASR Building, Rd No. 14, opp. Yamuna Residency, Ayyappa Society) → T-Hub Phase 2, Hyderabad, about 6 km
- **Office hours:** 10:30 am – 7:30 pm. The car leaves at 10:00 am and returns at 7:40 pm.
- **Fare:** ₹50 per ride (one way). Both ways = ₹100 a day.
- **Riders:** colleagues living within about 100 m of the pickup point

Riders opt in Monday to Friday, one way or both ways. They can book or cancel single trips and see what they owe. The driver tracks rides and payments and shares updates on WhatsApp.

Live: https://office-carpool.vercel.app (sign-in required; new users wait for the driver's approval).

**Stack:** Next.js 16 (App Router) + TypeScript + Tailwind CSS 4 on Vercel, Supabase (Auth, Postgres with Row Level Security, Realtime, `pg_cron`). Installable as a PWA.

## Run it locally

You need Node.js 20.9 or newer and a free [Supabase](https://supabase.com) project of your own. `psql` is optional, for the database tests.

### 1. Set up Supabase

1. Create a project (any region; pick one close to you).
2. In **SQL Editor**, run [`supabase/migrations/20261211000000_init.sql`](supabase/migrations/20261211000000_init.sql). It creates the tables, security rules, booking trigger and the daily auto-booking cron job, and enables `pg_cron`. Run any later files in `supabase/migrations/` after it, in name order.
3. In **Authentication → URL Configuration**, set Site URL to `http://localhost:3000` and add `http://localhost:3000/**` to Redirect URLs.

Email sign-in links work out of the box. On the free plan, Supabase's built-in email only sends to members of your Supabase organisation, which is enough for local development.

### 2. Configure and start

```bash
git clone https://github.com/AmitRajput-Dev/office-carpool.git
cd office-carpool
npm install
cp .env.example .env.local   # then fill in the Supabase URL and publishable (anon) key
npm run dev                  # http://localhost:3000
```

### 3. Make yourself the driver

Sign in once, then run this in the SQL Editor with your email:

```sql
update profiles set is_driver = true where id = (select id from auth.users where email = 'YOUR_EMAIL');
update riders set active = false, approved = true where user_id = (select id from auth.users where email = 'YOUR_EMAIL');
```

To try the rider side, sign in with a second account and approve it under **Driver tools**, or add an offline passenger there and book for them.

### Optional: Google sign-in

Create a Google OAuth client (type **Web application**) with the redirect URI `https://<your-project-ref>.supabase.co/auth/v1/callback`, then enable Google under **Authentication → Sign In / Providers** in Supabase. The "Continue with Google" button appears once the provider is enabled.

## Checks

```bash
npm run build    # must pass with no TypeScript errors
npm run lint
npm run check    # IST date, departure-lock and money helpers
psql "$SUPABASE_DB_URL" -v ON_ERROR_STOP=1 -f supabase/tests/rules.sql
```

The last one runs the database rules (seat limit, departure lock, approval, who can see payments) as real signed-in riders, inside a transaction that is rolled back. Set `SUPABASE_DB_URL` to your project's **session pooler** connection string (Supabase → **Connect**).

## Project layout

| Path | What it is |
|---|---|
| `app/` | Routes: the app (`page.tsx`), `login/`, auth callback and server actions, manifest and icons |
| `components/` | The client app: `carpool-app.tsx` holds state, Realtime and writes; one file per section |
| `lib/carpool.ts` | IST dates, departure locks, money formatting, error messages |
| `lib/load-data.ts` | Loads everything the app needs, on the server and in the browser |
| `proxy.ts` | Refreshes the Supabase session and sends signed-out visitors to `/login` |
| `supabase/migrations/` | Database schema. `supabase/schema.sql` is the original, readable copy |
| `supabase/tests/rules.sql` | Database rule checks |
| `docs/` | Product spec, infrastructure notes, design tokens, data model |
| `prototype/` | The original single-file prototype. Open `prototype/preview.html` to click through it |
| `CLAUDE.md` | Architecture notes and the rules every change must keep |

## Contributing

Issues and pull requests are welcome. For anything bigger than a small fix, open an issue first.

- Read the **Rules to keep** and **Database gotchas** sections of [`CLAUDE.md`](CLAUDE.md). Seat limits, departure locks and permissions live in the database, not only in the UI, and "today" is always Asia/Kolkata time.
- Schema changes go in a new file in `supabase/migrations/`. Never edit a migration that has already been applied.
- Run the checks above before opening a pull request.

## License

[MIT](LICENSE)
