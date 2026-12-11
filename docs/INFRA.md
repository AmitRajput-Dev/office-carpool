# Infrastructure — Office Carpool

## Recommended stack

| Need | Choice | Why |
|---|---|---|
| Frontend + API | **Next.js** (App Router, TypeScript) + **Tailwind** | One codebase, server actions, easy PWA |
| Hosting | **Vercel** | Free hobby tier, deploy from GitHub, HTTPS, preview links |
| Database | **Supabase Postgres** | Free tier, Row Level Security, Realtime, `pg_cron` built in |
| Auth | **Supabase Auth**: email magic link + Google | Free. Phone OTP needs a paid SMS provider (see below). |
| Scheduled jobs | **Supabase `pg_cron`** | Runs `fill_week()` daily inside the database, with no extra server |
| Realtime seats | **Supabase Realtime** on `bookings` | Seat counts update live on everyone's phone |
| Messaging | `wa.me` prefilled links (phase 1) | Free, no approval needed |
| Payments | UPI deep link + QR (phase 2) | Riders pay with any UPI app; the driver confirms receipt |
| Code | GitHub repo | Vercel deploys on every push |

Free tiers on Vercel and Supabase are normally plenty for 5–10 users. Check their current limits when you sign up.
Note: Supabase may pause free projects after a period of inactivity. Daily cron activity usually keeps it active; if it pauses, restore it from the dashboard.

## Accounts to create

1. **GitHub**: holds the code
2. **Supabase** (supabase.com): create a project in the **Mumbai (ap-south-1)** region, closest to Hyderabad
3. **Vercel** (vercel.com): sign in with GitHub
4. **Google Cloud** (optional): an OAuth client for "Sign in with Google" (Supabase docs: Auth → Providers → Google)

## Setup steps

1. **Supabase**
   - Settings → API: copy the Project URL and the `anon` key into `.env.local` (see `.env.example`).
   - Database → Extensions: enable `pg_cron`.
   - SQL Editor: run `supabase/schema.sql`.
   - Auth → URL configuration: set Site URL to your Vercel URL and add `http://localhost:3000` for development.
   - Auth → Providers: enable Email (magic link) and, optionally, Google.
2. **Make yourself the driver** (once, after you sign in the first time):
   ```sql
   update profiles set is_driver = true where id = (select id from auth.users where email = 'YOUR_EMAIL');
   update riders set active = false, approved = true where user_id = (select id from auth.users where email = 'YOUR_EMAIL');
   ```
3. **Vercel**: import the GitHub repo, add the env vars, deploy. Optionally add a domain.
4. **Share**: send colleagues the URL (Driver → Invite on WhatsApp). They sign in, you approve them, and they set their weekly plan.

## Environment variables

See `.env.example`.
- `NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_ANON_KEY`: browser-safe
- `SUPABASE_SERVICE_ROLE_KEY`: server only, for admin tasks. Never expose it to the browser.
- `NEXT_PUBLIC_APP_URL`: used in WhatsApp messages
- `WHATSAPP_*`: only if you add Cloud API reminders later

## Scheduled job

`schema.sql` creates `fill_week()`, plus a cron entry that runs daily at 05:00 IST and books each rider's plan
for the next 7 days. It is idempotent and never overrides a rider's cancellation.

## WhatsApp options

1. **Phase 1, free: `https://wa.me/?text=<encoded>` links.** These open WhatsApp with the message typed; the user picks the group and taps Send. No setup.
2. **Optional, automated: WhatsApp Business Platform (Cloud API) by Meta.** It can send reminders automatically (e.g. Sunday-night "your rides this week", monthly balance). It requires a Meta Business account, a phone number not already used on WhatsApp, pre-approved message templates, and per-message charges. You'd add a Supabase Edge Function or a Vercel cron route to send them. This is usually overkill for 4 riders.
3. Sending into a WhatsApp **group** automatically is not supported by the official API. Keep the share links for group posts.

## UPI payments (phase 2)

- Deep link: `upi://pay?pa=<UPI_ID>&pn=<NAME>&am=<AMOUNT>&cu=INR&tn=Carpool%20<MONTH>`
- On Android it opens the user's UPI app chooser. iPhone support for `upi://` links varies, so also show a QR code of the same link (e.g. with the `qrcode` npm package).
- The app can't confirm a UPI payment by itself. The driver records it under Driver → Record payment. (Optional later: a rider taps "I've paid" and the driver confirms.)

## SMS / phone sign-in (optional)

Supabase phone OTP needs an SMS provider (Twilio, MessageBird, Vonage, or a custom hook for an Indian provider like MSG91).
Sending SMS in India requires DLT registration. Email and Google sign-in avoid all of this.

## Security checklist

- RLS is enabled on every table (schema.sql does this)
- The service role key is only used on the server
- New users must be approved by the driver before they can book
- Seat limit and departure lock are enforced by a database trigger
- Back up with Supabase's daily backups (paid tiers) or a weekly `pg_dump` / CSV export
