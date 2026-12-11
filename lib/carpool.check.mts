// Run: npm run check
import assert from "node:assert/strict";
import { addDays, friendlyError, hasDeparted, istToday, nextWorkdays, rupees, time12, type Settings } from "./carpool.ts";

const settings = { depart_to: "10:00:00", depart_back: "19:40:00" } as Settings;
const at = (iso: string): number => Date.parse(iso);

// 23:30 UTC on 10 Dec is already 05:00 on 11 Dec in IST.
assert.equal(istToday(at("2026-12-10T23:30:00Z")), "2026-12-11");
assert.equal(istToday(at("2026-12-11T18:29:00Z")), "2026-12-11");
assert.equal(istToday(at("2026-12-11T18:30:00Z")), "2026-12-12");

assert.equal(addDays("2026-12-31", 1), "2027-01-01");

// Fri 11 Dec 2026: next 5 workdays skip the weekend.
assert.deepEqual(nextWorkdays("2026-12-11", [1, 2, 3, 4, 5]), ["2026-12-11", "2026-12-14", "2026-12-15", "2026-12-16", "2026-12-17"]);

// 10:00 IST = 04:30 UTC.
assert.equal(hasDeparted("2026-12-11", "to", settings, at("2026-12-11T04:29:00Z")), false);
assert.equal(hasDeparted("2026-12-11", "to", settings, at("2026-12-11T04:30:00Z")), true);
assert.equal(hasDeparted("2026-12-11", "back", settings, at("2026-12-11T04:30:00Z")), false);
assert.equal(hasDeparted("2026-12-10", "back", settings, at("2026-12-11T00:00:00Z")), true);
assert.equal(hasDeparted("2026-12-12", "to", settings, at("2026-12-11T12:00:00Z")), false);

assert.equal(time12("19:40:00"), "7:40 pm");
assert.equal(time12("00:05"), "12:05 am");
assert.equal(rupees(215000), "₹2,15,000");
assert.equal(friendlyError({ message: 'CAR_FULL' }, "x"), "Car full. Someone just took the last seat.");
assert.equal(friendlyError({ message: "boom" }, "x"), "x");

console.log("carpool checks passed");
