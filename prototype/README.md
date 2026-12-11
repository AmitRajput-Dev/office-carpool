# Prototype

- `index.html`: the published Claude artifact, unchanged. It reads and writes data through `claude.use("db")` and `claude.use("user")`, which exist only inside Claude.
- `preview.html`: the same page with `dev-shim.js` loaded first, so it runs in any browser. Data stays in your browser's localStorage.
- `screenshots/`: phone-width views (rider and driver)

## Try it locally
Open `preview.html` directly, or serve the folder (`npx serve .`) and try:
- `preview.html`: rider "Ravi"
- `preview.html?user=priya`: another rider (open in a second tab to see live sync)
- `preview.html?owner=1`: driver view (driver tools, ledger, book for others)
- `preview.html?reset=1`: clear the local data

The page loads its font from Google Fonts; without internet it falls back to the system font.

## Data shape used by the prototype
| Collection | Doc id | Fields |
|---|---|---|
| `bookings` | `{YYYY-MM-DD}_{to|back}_{pid}` | `id, date, slot, pid, fare, at, src ('plan'|'manual'), status ('on'|'off')` |
| `plans` | `{pid}` | `pid, days: {"1".."5": 'off'|'to'|'back'|'both'}, at` |
| `payments` | `p_{rand}` | `id, pid, amt, at` |
| `people` | `m_{rand}` (offline riders) | `pid, name, at` |
| `settings` | `main` | `fare, seats, to, back, days (JS getDay numbers)` |

Write rules: riders can write `bookings` and `plans`; only the owner writes `payments`, `people` and `settings`.
The production version moves all of this into Postgres. See `../docs/DATA_MODEL.md`.
