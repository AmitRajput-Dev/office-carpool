# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

Instructions for building Office Carpool. Read `docs/PLAN.md`, `docs/INFRA.md`, `docs/DESIGN.md` and `docs/DATA_MODEL.md` before writing code.
`prototype/index.html` is the reference for behaviour and look. Match it, then improve on it.

## Goal

Turn the prototype into a standalone, installable web app (PWA) that the driver hosts. It should have
real sign-in, a Postgres database, and a scheduled job that auto-books each rider's weekly plan.
In the prototype, auto-booking only ran when someone opened the page. The scheduled job removes that limitation.

## Repo state & commands

Next.js 16 conventions (`proxy.ts` instead of middleware, async `params`/`searchParams`, `PageProps`/`LayoutProps` globals) are in @AGENTS.md.

- `npm run dev` (http://localhost:3000), `npm run build`, `npm run lint`.
- `npm run check`: assert-based checks for the IST date, departure and money helpers in `lib/carpool.ts`.
- `psql "$SUPABASE_DB_URL" -v ON_ERROR_STOP=1 -f supabase/tests/rules.sql`: RLS/trigger checks run as real `authenticated` riders against the live DB, inside a transaction that rolls back. Re-run after any migration.
- Regenerate DB types after a migration: `curl -s -H "Authorization: Bearer $SUPABASE_ACCESS_TOKEN" https://api.supabase.com/v1/projects/fvngwytahqdixmfgiwxa/types/typescript | python3 -c 'import sys,json;print(json.load(sys.stdin)["types"])' > lib/supabase/database.types.ts`
- Prototype preview: `npx serve prototype`, then `preview.html` (rider Ravi), `?user=priya` (second rider; open two tabs to see live sync), `?owner=1` (driver), `?reset=1` (clear data). `dev-shim.js` fakes the `claude.use()` runtime with localStorage.

## App structure

- One page, like the prototype: `app/page.tsx` gates on approval, loads everything with `lib/load-data.ts` (server client), and hands it to `components/carpool-app.tsx`.
- `CarpoolApp` owns all client state and exposes it through `useCarpool()`; sections (`trips-section`, `plan-section`, `money-section`, `driver-section`) read from it. The tab bar is anchor links to section ids.
- Writes go straight from the browser Supabase client, so RLS and the booking trigger decide. Every write goes through `run()`, which shows a toast (trigger codes mapped by `friendlyError`) and reloads all data.
- Live seats: Realtime on `bookings` merges rows into state. Phones drop the socket in the background, so the app also reloads everything on `visibilitychange`.
- "Now" comes from the server on first render and then ticks every 30 s on the client, so departure locks match during hydration.

## Auth flow

- `proxy.ts` refreshes the Supabase session on every request and redirects signed-out users to `/login` (`/login` and `/auth/*` are public).
- Magic link: server action `sendMagicLink` → Supabase's default email → `/auth/callback?code=…` → `exchangeCodeForSession` (PKCE). The link must be opened in the same browser that requested it.
- Google: server action `signInWithGoogle` → Google → `/auth/callback` (same PKCE exchange). The login page shows the Google button only when Supabase reports the provider enabled (`/auth/v1/settings`).
- Supabase free tier with built-in email: templates can't be edited, mail goes only to the Supabase org's team members, and only 2 emails/hour. Riders sign in with Google; email links are a fallback for the driver.
- Supabase Auth `site_url` is the production URL; `uri_allow_list` holds `http://localhost:3000/**` and `https://office-carpool.vercel.app/**`. A new domain must be added there or sign-in redirects fall back to `site_url`.
- Google OAuth client lives in Google Cloud project `project-00086cc6-1906-4137-8d8`. Its only redirect URI is Supabase's callback, so new app domains need no change there.

## Deployment

- Vercel project `tirri/office-carpool`, connected to GitHub `AmitRajput-Dev/office-carpool`: every push to `main` deploys to production at https://office-carpool.vercel.app.
- Functions run in `syd1`, next to the Supabase database (ap-southeast-2). Keep them co-located; each page load makes several DB round trips.
- Vercel env: `NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_ANON_KEY` (production + preview), `NEXT_PUBLIC_APP_URL` (production). `SUPABASE_DB_URL` and `SUPABASE_ACCESS_TOKEN` are local tooling only; never add them to Vercel.
- The production domain is public; per-deployment URLs are behind Vercel Authentication (use `vercel curl`).

## Stack (do not change without asking)

- Next.js (App Router) + TypeScript + Tailwind CSS, deployed on Vercel
- Supabase: Auth (email magic link + Google), Postgres, Row Level Security, `pg_cron`
- `@supabase/ssr` for auth in Next.js
- PWA: web manifest + icons + a minimal service worker. It must be installable with "Add to Home screen".
- Time zone: Asia/Kolkata everywhere. Never use UTC dates for "today".

## Build order

### Phase 1: MVP (build this first, then stop and show the user)
1. Scaffold the Next.js app, Tailwind, Supabase client, `.env.example` → `.env.local`.
2. Apply `supabase/schema.sql` (it is the source of truth for data rules; put it in `supabase/migrations/`).
3. Auth: sign-in page with email magic link and Google. New users land as unapproved riders. They see a "Waiting for the driver to approve you" screen.
4. Screens from the prototype (see `docs/PLAN.md` § Screens):
   - Home: hero, next-ride card, day tabs, two trip cards (book / cancel), WhatsApp share
   - Weekly plan: Mon–Fri × Off / Office / Home / Both, presets, cost summary, save → calls `apply_plan`
   - Money: rider balance, or the driver's ledger with Collected / To collect totals
   - Driver: approve riders, add offline riders, book on behalf of a rider, record payments, settings
   - Bottom tab bar on mobile
5. Realtime: subscribe to `bookings` with Supabase Realtime so seat counts update live.
6. Deploy to Vercel. Give the user the URL and the steps to make themselves the driver (see INFRA.md).

### Phase 2
- UPI "Pay now" deep link + QR code on the rider's balance card (see INFRA.md § UPI)
- WhatsApp: prefilled `wa.me` share links (already in the prototype); optional Cloud API reminders
- Rider history page (past rides, payments), monthly statement, CSV export for the driver
- Driver "mark no-show" (status `noshow`, still charged) vs "remove" (status `off`, not charged)
- Holidays: the driver marks a date as no-trip; auto-booking skips it

### Phase 3 (only if asked)
- Push notifications (web push) for "car leaving in 10 min" and "trip cancelled by driver"
- Live location sharing during the trip

## Rules to keep

- Seat limit and departure lock are enforced **in the database** (trigger in schema.sql), not only in the UI.
- Riders can change only their own bookings and plan. Only the driver records payments or edits settings.
- A ride is charged when its date arrives (`ride_date <= today` and status `on` or `noshow`).
- Changing the fare affects new bookings only. Each booking stores its own `fare`.
- Cancelling sets `status = 'off'`. Never hard-delete bookings, because the ledger depends on history.
- Auto-booking never re-books a trip the rider cancelled (an `off` row blocks it).
- Show money in ₹ with Indian grouping (`toLocaleString('en-IN')`).
- Treat all names from the database as text, never HTML.
- Mobile first: design at 360–430 px wide, with tap targets at least 44 px.

## Database gotchas (from supabase/schema.sql)

- `schema.sql` is run-once and not idempotent (`create type`, settings insert, `alter publication`, `cron.schedule`). Applied to the live project on 2026-12-11 as `supabase/migrations/20261211000000_init.sql`; schema changes now go in new migration files. Apply with `psql "$SUPABASE_DB_URL" -v ON_ERROR_STOP=1 --single-transaction -f <file>` (env from `.env.local`).
- Supabase grants `anon`/`authenticated` table-level privileges on every new public table by default. Column-level `revoke` is a no-op against that; revoke at table level, then grant the allowed columns back.
- `auth.uid() is null` is treated as admin by `check_booking` and `guard_rider` (SQL editor, cron, **service-role client**). A service-role call skips the approval check, the departure lock and the fare override. Never use the service role for actions a rider starts. Use the user's session client so RLS and the trigger apply.
- The trigger raises bare codes: `CAR_FULL`, `DEPARTED`, `NOT_APPROVED`, `DRIVER_ONLY`; `apply_plan` raises `FORBIDDEN`. The UI maps these to human messages.
- Sign-up trigger `handle_new_user` creates a `profiles` row plus an unapproved `riders` row. The app does not insert these.
- `apply_plan(rider)` runs as the caller (security invoker), so RLS applies. `fill_week()` is cron-only (execute revoked from clients).
- `ledger` view runs as the caller: a rider gets every rider's row, but `paid_total` is filled in only for themselves (payments RLS), so other rows show wrong balances. Rider UI must filter to its own `rider_id`.
- A `bookings_delete` policy exists for the driver. Don't use it; cancel with `status = 'off'`.
- Weekdays: the DB uses ISO numbering (1 = Mon … 7 = Sun; `settings.workdays`, `plans.mon..fri`). The prototype used JS `getDay()` (0 = Sun).
- The driver also has a `riders` row; INFRA.md setup sets it `active = false`.
- Realtime publication covers `bookings` only.

## Porting from the prototype

- The prototype computes "today" and the departure check from the device's local `Date`. Don't copy that: use IST (Asia/Kolkata) on the client, and the DB's `local_today()` server-side.
- The prototype builds HTML with `innerHTML` + `esc()`. In React, render names as JSX text; never `dangerouslySetInnerHTML`.
- The prototype's auto-fill-on-page-open (`autoFill`/`applyPlan`) is replaced by `pg_cron` `fill_week()` plus calling `apply_plan` on save.

## Done means

- `npm run build` passes, with no TypeScript errors
- Works on an Android phone in Chrome, installed to the home screen
- Two riders booking the last seat at the same moment: one succeeds, one gets "Car full"
- A rider cannot see another rider's payments
- The cron job books next week's planned seats without anyone opening the app
