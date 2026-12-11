# Product plan — Office Carpool

## 1. Problem

The driver commutes every weekday by car from Madhapur to T-Hub Phase 2, Hyderabad (about 6 km).
Several colleagues living within about 100 m currently take cabs. They want to ride along and pay
₹50 per one-way ride. The driver needs:

- an easy way for colleagues to opt in (regular days, one way or both ways) or book single trips
- a fixed seat limit (4 passengers)
- a record of who rode and who owes what, and a way to record payments
- sharing on WhatsApp, where the group already talks

## 2. Users and roles

| Role | Who | Can do |
|---|---|---|
| Driver (owner/admin) | The car owner, one person | Everything: approve riders, add offline riders, book or cancel for anyone, record payments, change settings, see all balances |
| Rider (approved) | Colleagues | Set own weekly plan, book or cancel own trips (before departure), see own balance and payments, see who is on each trip |
| Pending | Signed up, not yet approved | See a waiting screen only |
| Offline rider | Colleague without the app | Exists only as a name. The driver manages everything for them. |

## 3. Core concepts

- **Trip** = a date + a slot. Slot `to` = to office (default 10:00), slot `back` = back home (default 19:40).
- **Workdays** = Mon–Fri (configurable).
- **Booking** = rider + trip, with a status:
  - `on`: booked; charged once the date arrives
  - `off`: cancelled; not charged
  - `noshow` (phase 2): booked but didn't turn up; still charged
- **Weekly plan** = for each of Mon–Fri, one of `off | to | back | both`.
- **Fare** is stored on each booking when it's created (default ₹50).
- **Balance** = sum of fares of charged bookings − sum of payments. Positive means the rider owes money.

## 4. Business rules

1. Seat limit: at most `seats` (default 4) bookings with status `on` per trip. Enforced in the database.
2. Riders can't book or cancel after the trip's departure time. The driver can, to fix mistakes.
3. Auto-booking from plans:
   - Runs daily (cron) for the next 7 days, and immediately when a rider saves their plan.
   - Creates `on` bookings for planned slots if the trip isn't full and no row exists yet.
   - An existing `off` row (the rider cancelled that trip) is respected: it is never re-booked automatically.
   - When a rider saves a new plan, upcoming plan-created bookings that are no longer in the plan are set to `off`, and newly planned slots are booked (even if previously cancelled).
4. A ride counts toward the balance when `ride_date <= today (IST)` and status is `on` or `noshow`.
5. Changing the fare only affects bookings created afterwards.
6. Only the driver records, edits or deletes payments.
7. Riders see names on every trip (it's a shared car), but only their own money.

## 5. Screens (mobile first; see prototype screenshots)

### Home / Trips
- Hero: app name, greeting, route Madhapur → T-Hub (6 km · 20–30 min), pickup point, office hours, "Open route in Maps"
- Next-ride card: the rider's next booked trip ("Today · 7:40 pm · Booked ✓"), or for the driver the next trip with its rider count
- "This week" + WhatsApp **Share** button: opens `wa.me` with the week's list prefilled
- Day tabs for the next 5 workdays: weekday, date, two mini bars (morning fill, evening fill), green dot if booked
- Two trip cards for the selected day: icon (sun/moon), title, direction, departure time, seat chips (avatar + name, "You" for self, dashed "Free seat"), "x of 4 free", main button (Book seat · ₹50 / Cancel my seat / Car full / Departed)
- Driver extras: × on each seat chip to remove a rider; the main button books for the passenger selected in Weekly plan

### Weekly plan
- Driver: a passenger picker at the top (who the plan and booking buttons act for)
- Five rows Mon–Fri, each a 4-way segmented control: Off / Office / Home / Both
- Presets: Both ways Mon–Fri, Mornings only, Evenings only, Clear all
- Summary: "10 rides a week ≈ ₹500/week · ₹2,150/month", and a Save button (disabled when unchanged)

### Money
- Rider: "You owe ₹X" (or Settled/Credit), rides taken · upcoming, total fare and amount paid
- Phase 2: "Pay via UPI" button + QR code
- Driver: Collected / To collect tiles; a list of riders with avatar, rides, paid, and a balance pill; "Send balances on WhatsApp" + Copy

### Driver
- Pending approvals (approve / reject)
- Record payment: rider, amount, method (cash/UPI), date; history with delete
- Passengers: add an offline rider by name (+ optional phone); deactivate a rider
- Invite: WhatsApp invite message with the app link
- Settings: fare, seats, departure times, workdays, pickup text, office text, UPI ID

### Navigation
- Bottom tab bar on mobile: Trips · Plan · Money · Driver (Driver only for the driver)

## 6. WhatsApp messages (templates)

Week list:
```
🚗 *Office carpool this week*
To T-Hub 10:00 am · Back 7:40 pm · ₹50/ride

*Mon, 14 Dec*
☀️ Office: Ravi, Priya (2 free)
🌙 Home: Ravi (3 free)
...
Book or cancel: <APP_URL>
```
Balances:
```
Carpool balances (₹50/ride) as of 14 Dec:
• Ravi: 8 rides, ₹400 due
Details: <APP_URL>
Thanks! 🚗
```
Invite:
```
Hi! I drive to T-Hub every weekday from Madhapur (leave 10:00 am, return 7:40 pm). ₹50 per ride. Set your days and book a seat here: <APP_URL>
```

## 7. Phases

- **Phase 1 (MVP):** auth + approval, trips, weekly plan with cron auto-booking, money, driver tools, PWA, WhatsApp share links
- **Phase 2:** UPI pay link/QR, no-show status, holidays, history and monthly statement, CSV export
- **Phase 3:** push notifications, optional live location, optional WhatsApp Cloud API reminders

## 8. Out of scope

Public ride matching, multiple drivers or cars, in-app payment processing, GPS tracking (unless phase 3 is requested).

## 9. Note for the driver

Taking money for rides in a private (white-plate) car may count as commercial use under motor-vehicle and
insurance rules. Check with your insurer, and frame it as fuel or cost-sharing among colleagues. This is not legal advice.
