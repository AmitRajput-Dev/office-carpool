# Office Carpool

A small, mobile-first web app for one driver and a few colleagues who share a daily ride to the office.

- **Driver:** Tata Curvv EV (4 passenger seats)
- **Route:** Madhapur (pickup at ASR Building, Rd No. 14, opp. Yamuna Residency, Ayyappa Society) → T-Hub Phase 2, Hyderabad, about 6 km
- **Office hours:** 10:30 am – 7:30 pm. The car leaves at 10:00 am and returns at 7:40 pm.
- **Fare:** ₹50 per ride (one way). Both ways = ₹100 a day.
- **Riders:** colleagues living within about 100 m of the pickup point

Riders opt in Monday to Friday, one way or both ways. They can book or cancel single trips and see what they owe. The driver tracks rides and payments and shares updates on WhatsApp.

## What's in this folder

| Path | What it is |
|---|---|
| `CLAUDE.md` | Instructions for Claude Code: what to build, in what order, and the rules to keep |
| `docs/PLAN.md` | Product spec: users, features, business rules, screens, phases |
| `docs/INFRA.md` | Recommended stack, accounts to create, setup, deploy, costs, WhatsApp and UPI options |
| `docs/DESIGN.md` | Colours, type, components, and layout taken from the prototype |
| `docs/DATA_MODEL.md` | Tables and how prototype data maps to them |
| `supabase/schema.sql` | Ready-to-run Postgres schema for Supabase: tables, security rules, seat limit, weekly auto-booking |
| `.env.example` | Environment variables the app needs |
| `prototype/index.html` | The working prototype (a Claude artifact). It uses the `claude.use(...)` runtime for data. |
| `prototype/preview.html` | The same prototype with a local stand-in for that runtime. Open it in a browser to click through. |
| `prototype/screenshots/` | The prototype on a phone, as a rider and as the driver |

## Quick start (for you)

1. Open `prototype/preview.html` in a browser to see how it works. Add `?owner=1` to the address to see the driver view.
2. Create the accounts listed in `docs/INFRA.md` (Supabase, Vercel, GitHub). All have free tiers.
3. Open this folder in Claude Code and say: *"Read CLAUDE.md and build phase 1."*
