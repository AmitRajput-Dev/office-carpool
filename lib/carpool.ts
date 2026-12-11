import type { Tables } from "./supabase/database.types";

export type Settings = Tables<"settings">;
export type Rider = Tables<"riders">;
export type Booking = Tables<"bookings">;
export type Plan = Tables<"plans">;
export type LedgerRow = Tables<"ledger">;
export type Payment = Tables<"payments">;
export type Slot = "to" | "back";
export type PlanChoice = "off" | "to" | "back" | "both";
export type Weekday = "mon" | "tue" | "wed" | "thu" | "fri";

export const SLOTS: Slot[] = ["to", "back"];
export const WEEKDAYS: [Weekday, string][] = [
  ["mon", "Mon"],
  ["tue", "Tue"],
  ["wed", "Wed"],
  ["thu", "Thu"],
  ["fri", "Fri"],
];
export const PLAN_OPTIONS: [PlanChoice, string][] = [
  ["off", "Off"],
  ["to", "Office"],
  ["back", "Home"],
  ["both", "Both"],
];

const TZ = "Asia/Kolkata";
const DAY_MS = 86_400_000;

export function istToday(nowMs: number): string {
  return new Intl.DateTimeFormat("en-CA", { timeZone: TZ }).format(nowMs);
}

export function istMinutes(nowMs: number): number {
  const parts = new Intl.DateTimeFormat("en-GB", { timeZone: TZ, hour: "2-digit", minute: "2-digit", hourCycle: "h23" })
    .formatToParts(nowMs);
  const get = (t: string): number => Number(parts.find((p) => p.type === t)?.value ?? 0);
  return get("hour") * 60 + get("minute");
}

const utc = (ymd: string): Date => new Date(`${ymd}T00:00:00Z`);

export function addDays(ymd: string, n: number): string {
  return new Date(utc(ymd).getTime() + n * DAY_MS).toISOString().slice(0, 10);
}

export function isoWeekday(ymd: string): number {
  return utc(ymd).getUTCDay() || 7;
}

export function nextWorkdays(today: string, workdays: number[], count = 5): string[] {
  const out: string[] = [];
  for (let i = 0; out.length < count && i < 21; i++) {
    const d = addDays(today, i);
    if (workdays.includes(isoWeekday(d))) out.push(d);
  }
  return out;
}

export function formatDay(ymd: string, options: Intl.DateTimeFormatOptions): string {
  return utc(ymd).toLocaleDateString("en-IN", { timeZone: "UTC", ...options });
}

export function dayLabel(ymd: string, today: string): string {
  return ymd === today ? "Today" : formatDay(ymd, { weekday: "short", day: "numeric", month: "short" });
}

const toMinutes = (time: string): number => {
  const [h, m] = time.split(":").map(Number);
  return h * 60 + m;
};

export function departTime(settings: Settings, slot: Slot): string {
  return slot === "to" ? settings.depart_to : settings.depart_back;
}

export function hasDeparted(ymd: string, slot: Slot, settings: Settings, nowMs: number): boolean {
  const today = istToday(nowMs);
  if (ymd !== today) return ymd < today;
  return istMinutes(nowMs) >= toMinutes(departTime(settings, slot));
}

export function time12(time: string): string {
  const [h, m] = time.split(":").map(Number);
  return `${h % 12 || 12}:${String(m).padStart(2, "0")} ${h >= 12 ? "pm" : "am"}`;
}

export function rupees(n: number): string {
  return `₹${Math.round(n).toLocaleString("en-IN")}`;
}

export function slotsFor(choice: PlanChoice): Slot[] {
  if (choice === "both") return ["to", "back"];
  return choice === "off" ? [] : [choice];
}

const AVATAR_COLOURS = ["#6d5dfc", "#e8590c", "#0ca678", "#d6336c", "#1c7ed6", "#f08c00", "#7048e8", "#2f9e44", "#c2255c", "#1098ad"];

export function avatarColour(id: string): string {
  let h = 0;
  for (const c of id) h = (h * 31 + c.charCodeAt(0)) >>> 0;
  return AVATAR_COLOURS[h % AVATAR_COLOURS.length];
}

export function initials(name: string): string {
  const w = name.trim().split(/\s+/);
  return ((w[0]?.[0] ?? "?") + (w[1]?.[0] ?? "")).toUpperCase();
}

export function whatsappLink(text: string): string {
  return `https://wa.me/?text=${encodeURIComponent(text)}`;
}

const ERROR_TEXT: Record<string, string> = {
  CAR_FULL: "Car full. Someone just took the last seat.",
  DEPARTED: "This trip has already left.",
  NOT_APPROVED: "The driver hasn't approved you yet.",
  DRIVER_ONLY: "Only the driver can do that.",
  FORBIDDEN: "Only the driver can do that.",
};

export function friendlyError(error: unknown, fallback: string): string {
  const message = typeof error === "object" && error !== null && "message" in error ? String(error.message) : "";
  const code = Object.keys(ERROR_TEXT).find((k) => message.includes(k));
  return code ? ERROR_TEXT[code] : fallback;
}
