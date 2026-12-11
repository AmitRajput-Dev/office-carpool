# Data model

The full definitions, security rules and functions are in `supabase/schema.sql`.

| Table | Purpose | Key columns |
|---|---|---|
| `profiles` | One per signed-in user | `id` (= auth user), `full_name`, `phone`, `is_driver` |
| `riders` | Everyone who can ride, including offline riders | `id`, `user_id` (null for offline), `name`, `phone`, `approved`, `active` |
| `settings` | A single row of trip settings | `fare`, `seats`, `depart_to`, `depart_back`, `workdays` (ISO 1=Mon…7=Sun), `pickup`, `office`, `upi_id`, `upi_name`, `timezone` |
| `plans` | A weekly plan per rider | `rider_id`, `mon`…`fri` ∈ `off/to/back/both` |
| `bookings` | One row per rider per trip | `ride_date`, `slot` (`to`/`back`), `rider_id`, `fare`, `status` (`on`/`off`/`noshow`), `source` (`manual`/`plan`/`driver`); unique (`ride_date`, `slot`, `rider_id`) |
| `payments` | Money received by the driver | `rider_id`, `amount`, `method`, `paid_on`, `note` |
| `ledger` (view) | A balance per rider | `rides_taken`, `fare_total`, `paid_total`, `balance`, `upcoming` |

## Functions
- `is_driver()`, `my_rider_id()`: helpers used by the security rules
- `check_booking()` trigger: seat limit (with a lock so two people can't take the last seat), departure lock for riders, fare fixed from settings, approval check
- `apply_plan(rider uuid)`: called when a plan is saved; syncs the next 7 days
- `fill_week(start date)`: called by cron daily; books planned seats for the next 7 days without overriding cancellations

## Mapping from the prototype
The prototype stored documents in collections `bookings`, `plans`, `payments`, `people`, `settings`:
- `bookings/{date}_{slot}_{pid}` → `bookings` row; `status 'on'|'off'`, `src` → `source`
- `plans/{pid}.days` used JS weekday keys `"1"`…`"5"` (Mon–Fri) → `plans.mon`…`fri`
- `people/{m_xxx}` (offline riders) → `riders` with `user_id = null`
- `payments/{id}` `{pid, amt, at}` → `payments(rider_id, amount, paid_on)`
- `settings/main` `{fare, seats, to, back, days}` → `settings` (`days` used JS `getDay()` where 0=Sun; the database uses ISO weekdays where 7=Sun)

There's no automatic export from the prototype. If real data was entered there, re-enter the riders, plans and payment totals by hand.
