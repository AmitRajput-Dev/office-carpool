# Design — Office Carpool

Taken from `prototype/index.html`. See `prototype/screenshots/` for phone views.

## Feel
A modern commuter app: calm, confident, quick to use one-handed. Indigo dusk + sunrise amber on soft grey.
Morning things are amber with a sun icon; evening things are indigo with a moon icon.

## Type
- **Plus Jakarta Sans** (Google Fonts), weights 500 / 600 / 700 / 800
- Titles 24–32 px, weight 800, letter-spacing -0.02em
- Body 16 px / 1.5; small labels 12–14 px; nothing under 12 px
- Numbers: `font-variant-numeric: tabular-nums`

## Colour tokens (light / dark)

| Token | Light | Dark | Use |
|---|---|---|---|
| `--bg` | #f2f3f8 | #0b0e15 | Page |
| `--card` | #ffffff | #151a25 | Cards |
| `--soft` | #f6f7fb | #1b2130 | Inputs, chips, tiles |
| `--ink` | #11131b | #eef0f7 | Text, primary dark buttons |
| `--mut` | #687084 | #97a0b5 | Secondary text |
| `--line` | #e5e7ef | #252c3b | Borders |
| `--am` | #f59e0b | #f59e0b | Morning / to office |
| `--amS` | #fff5df | #2b2212 | Morning tint |
| `--pm` | #5145e5 | #8b84ff | Evening / back home |
| `--pmS` | #efeeff | #1d1b3d | Evening tint |
| `--ok` / `--okS` | #0f8a55 / #e3f7ec | #4fd699 / #12301f | Booked, settled, collected |
| `--bad` / `--badS` | #d92d20 / #fdecea | #ff8a80 / #3a1715 | Cancel, amount due |
| WhatsApp | #1fa855 | same | WhatsApp buttons |

Hero gradient: `radial-gradient(120% 90% at 100% 0, #7c5cff55, transparent 60%), linear-gradient(150deg, #12123a, #2a2380 55%, #4b36c9)`, white text, bottom corners rounded 30 px.

## Shape and depth
- Cards: radius 22 px, 1 px `--line` border, shadow `0 1px 2px rgb(16 24 40/.05), 0 10px 30px -10px rgb(16 24 40/.12)`
- Buttons: radius 12–14 px, min height 44 px (main trip button 50 px); press feedback `scale(.97)`
- Pills / tags: fully rounded

## Components
- **Next-ride card**: overlaps the hero bottom by 44 px; icon tile 48 px; status pill on the right
- **Day tab**: 74 px min wide; weekday 12 px, date 20 px/800; two 4 px bars filled by `taken/seats` (amber, indigo); green 8 px dot when booked; selected = inverted (ink background)
- **Trip card**: header (icon tile 42 px, title + direction, time 26 px/800 with small am/pm); seat grid `repeat(auto-fill, minmax(120px, 1fr))`; seat chip = 32 px avatar with initials (colour hashed from id) + name; free seat = dashed outline; footer "x of 4 free" + full-width action
- **Segmented control** (weekly plan): 4 options inside a soft track; selected Office = amber, Home = indigo, Both = diagonal amber/indigo split
- **Balance pill**: red tint "₹X due", green tint "Settled" / "₹X credit"
- **Bottom tab bar** (≤ 720 px): floating, 12 px from edges, blurred translucent card, 4 icons + labels
- **Toast**: dark pill above the tab bar, 2.6 s

## Avatar colours
`#6d5dfc #e8590c #0ca678 #d6336c #1c7ed6 #f08c00 #7048e8 #2f9e44 #c2255c #1098ad`, picked by a hash of the rider id.

## Motion
Only the button press and the toast slide. Respect `prefers-reduced-motion`.
