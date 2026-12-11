"use client";

import { useState } from "react";
import { signOut } from "@/app/auth/actions";
import { dayLabel, departTime, formatDay, hasDeparted, rupees, SLOTS, time12, whatsappLink, type Slot } from "@/lib/carpool";
import { useCarpool } from "./carpool-app";
import { CarLogo, MoonIcon, SunIcon, WhatsAppIcon } from "./icons";
import { PassengerPicker } from "./passenger-picker";
import { Avatar, Card, Section } from "./ui";

const APP_URL = process.env.NEXT_PUBLIC_APP_URL ?? "";
const MAPS_URL =
  "https://www.google.com/maps/dir/?api=1&origin=Yamuna+Residency+Ayyappa+Society+Madhapur+Hyderabad&destination=T-Hub+Phase+2+Hyderabad&travelmode=driving";

const SLOT_META: Record<Slot, { title: string; route: string; icon: typeof SunIcon; tint: string }> = {
  to: { title: "To office", route: "Madhapur → T-Hub", icon: SunIcon, tint: "bg-am-soft text-[#b86e00] dark:text-am" },
  back: { title: "Back home", route: "T-Hub → Madhapur", icon: MoonIcon, tint: "bg-pm-soft text-pm" },
};

export function Hero() {
  const { me, data } = useCarpool();
  const s = data.settings;
  const who = me.isDriver
    ? `You're driving${me.firstName ? `, ${me.firstName}` : ""} · ${time12(s.depart_to)} & ${time12(s.depart_back)}`
    : `Hi ${me.firstName || "there"} 👋 · book your seat below`;

  return (
    <header className="bg-hero rounded-b-[30px] pb-16 pt-[max(22px,env(safe-area-inset-top))] text-white">
      <div className="mx-auto max-w-[1040px] px-4">
        <div className="flex items-center gap-3">
          <div className="grid size-11 flex-none place-items-center rounded-[14px] bg-white/12">
            <CarLogo />
          </div>
          <div className="min-w-0 flex-1">
            <h1 className="text-[clamp(24px,5vw,32px)] font-extrabold leading-tight tracking-[-0.02em]">Office carpool</h1>
            <p className="mt-0.5 text-sm text-white/75">{who}</p>
          </div>
          <form action={signOut}>
            <button type="submit" className="press min-h-11 rounded-xl px-2 text-sm font-semibold text-white/75">
              Sign out
            </button>
          </form>
        </div>
        <div className="mt-5 flex items-center gap-2.5 text-sm font-semibold">
          <span className="flex items-center gap-1.5 whitespace-nowrap">
            <i className="size-2.5 rounded-full bg-am shadow-[0_0_0_4px_#f59e0b40]" />
            Madhapur
          </span>
          <span className="relative h-0.5 flex-1 bg-[repeating-linear-gradient(90deg,#ffffffa0_0_6px,transparent_6px_12px)]">
            <span className="absolute -top-[22px] left-1/2 -translate-x-1/2 whitespace-nowrap text-xs text-white/70">
              6 km · 20–30 min
            </span>
          </span>
          <span className="flex items-center gap-1.5 whitespace-nowrap">
            <i className="size-2.5 rounded-full bg-[#a99cff] shadow-[0_0_0_4px_#a99cff40]" />
            T-Hub Phase 2
          </span>
        </div>
        <div className="mt-3.5 flex flex-wrap gap-2 text-[13px]">
          <span className="rounded-full border border-white/15 bg-white/10 px-3 py-1.5">Pickup: {s.pickup}</span>
          <span className="rounded-full border border-white/15 bg-white/10 px-3 py-1.5">Office 10:30 am – 7:30 pm</span>
          <a
            href={MAPS_URL}
            target="_blank"
            rel="noopener"
            className="rounded-full border border-white/15 bg-white/10 px-3 py-1.5 font-bold"
          >
            Open route in Maps ↗
          </a>
        </div>
      </div>
    </header>
  );
}

function NextRide() {
  const { me, data, now, today, days, tripRiders } = useCarpool();
  let found: [string, Slot] | null = null;
  for (const d of days) {
    for (const slot of SLOTS) {
      if (found || hasDeparted(d, slot, data.settings, now)) continue;
      const list = tripRiders(d, slot);
      if (me.isDriver ? list.length > 0 : list.some((b) => b.rider_id === me.riderId)) found = [d, slot];
    }
  }

  if (!found) {
    return (
      <Card className="relative -mt-11 flex items-center gap-3.5 px-[18px] py-4">
        <span className={`grid size-12 flex-none place-items-center rounded-2xl ${SLOT_META.to.tint}`}>
          <SunIcon />
        </span>
        <div>
          <small className="block text-xs font-semibold text-mut">Next ride</small>
          <b className="block text-lg leading-tight">{me.isDriver ? "No bookings yet this week" : "No rides booked yet"}</b>
        </div>
        <a href={me.isDriver ? "#driver" : "#plan"} className="ml-auto whitespace-nowrap rounded-full bg-soft px-2.5 py-1.5 text-[13px] font-bold">
          {me.isDriver ? "Invite ↓" : "Set plan ↓"}
        </a>
      </Card>
    );
  }

  const [d, slot] = found;
  const n = tripRiders(d, slot).length;
  const meta = SLOT_META[slot];
  const Icon = meta.icon;
  return (
    <Card className="relative -mt-11 flex items-center gap-3.5 px-[18px] py-4">
      <span className={`grid size-12 flex-none place-items-center rounded-2xl ${meta.tint}`}>
        <Icon />
      </span>
      <div>
        <small className="block text-xs font-semibold text-mut">{me.isDriver ? "Next trip" : "Your next ride"}</small>
        <b className="block text-lg leading-tight">
          {dayLabel(d, today)} · {time12(departTime(data.settings, slot))}
        </b>
        <small className="block text-xs font-semibold text-mut">{meta.route}</small>
      </div>
      <span className="ml-auto whitespace-nowrap rounded-full bg-ok-soft px-2.5 py-1.5 text-[13px] font-bold text-ok">
        {me.isDriver ? `${n} rider${n === 1 ? "" : "s"}` : "Booked ✓"}
      </span>
    </Card>
  );
}

function weekText(ctx: ReturnType<typeof useCarpool>): string {
  const { data, days, tripRiders, nameOf } = ctx;
  const s = data.settings;
  const lines = ["🚗 *Office carpool this week*", `To T-Hub ${time12(s.depart_to)} · Back ${time12(s.depart_back)} · ${rupees(s.fare)}/ride`, ""];
  for (const d of days) {
    lines.push(`*${formatDay(d, { weekday: "short", day: "numeric", month: "short" })}*`);
    for (const [slot, label] of [["to", "☀️ Office"], ["back", "🌙 Home"]] as const) {
      const names = tripRiders(d, slot).map((b) => nameOf(b.rider_id));
      lines.push(`${label}: ${names.length ? names.join(", ") : "—"} (${s.seats - names.length} free)`);
    }
  }
  lines.push("", `Book or cancel: ${APP_URL}`);
  return lines.join("\n");
}

export function TripsSection() {
  const ctx = useCarpool();
  const { me, data, today, days, tripRiders, target } = ctx;
  const [picked, setPicked] = useState<string | null>(null);
  const sel = picked && days.includes(picked) ? picked : days[0];

  return (
    <>
      <NextRide />
      <Section
        id="trips"
        title="This week"
        action={
          <a
            href={whatsappLink(weekText(ctx))}
            target="_blank"
            rel="noopener"
            className="press inline-flex min-h-10 items-center gap-2 rounded-xl bg-wa px-3 text-sm font-bold text-white"
          >
            <WhatsAppIcon />
            Share
          </a>
        }
      >
        {me.isDriver && <PassengerPicker className="mb-3" />}
        <div role="group" aria-label="Day" className="flex snap-x gap-2 overflow-x-auto px-0.5 pb-1.5 pt-0.5 [scrollbar-width:none]">
          {days.map((d) => {
            const fill = (slot: Slot): number => Math.min(1, tripRiders(d, slot).length / data.settings.seats);
            const mine = target !== null && data.bookings.some((b) => b.ride_date === d && b.rider_id === target && b.status === "on");
            const selected = d === sel;
            return (
              <button
                key={d}
                type="button"
                aria-pressed={selected}
                onClick={() => setPicked(d)}
                className={`press relative grid min-w-[74px] flex-1 snap-start justify-items-center gap-0.5 rounded-2xl border px-1.5 pb-[9px] pt-2.5 ${selected ? "border-ink bg-ink text-page" : "border-line bg-card"}`}
              >
                <span className={`text-xs font-bold ${selected ? "opacity-70" : "text-mut"}`}>
                  {d === today ? "Today" : formatDay(d, { weekday: "short" })}
                </span>
                <span className="text-xl font-extrabold">{Number(d.slice(8))}</span>
                <span className="mt-[3px] grid w-9 gap-[3px]" aria-hidden>
                  {(["to", "back"] as const).map((slot) => (
                    <i
                      key={slot}
                      className="h-1 rounded-sm"
                      style={{
                        background: `linear-gradient(90deg, var(--${slot === "to" ? "am" : "pm"}) ${fill(slot) * 100}%, var(--line) 0)`,
                      }}
                    />
                  ))}
                </span>
                {mine && <span aria-label="Booked" className="absolute right-2 top-2 size-2 rounded-full bg-ok" />}
              </button>
            );
          })}
        </div>
        <div className="mt-3 grid gap-3.5 sm:grid-cols-2">
          {SLOTS.map((slot) => (
            <TripCard key={`${sel}-${slot}`} date={sel} slot={slot} />
          ))}
        </div>
        <p className="mx-1 mt-2.5 text-[13px] text-mut">
          {me.isDriver
            ? "Pick a passenger above to book for them. Tap × to remove someone from a trip."
            : "Each ride is charged on its day. Cancel any time before the car leaves."}
        </p>
      </Section>
    </>
  );
}

function TripCard({ date, slot }: { date: string; slot: Slot }) {
  const { supabase, me, data, now, tripRiders, nameOf, target, busy, run } = useCarpool();
  const s = data.settings;
  const list = tripRiders(date, slot);
  const free = Math.max(0, s.seats - list.length);
  const mine = target ? list.find((b) => b.rider_id === target) : undefined;
  const departed = hasDeparted(date, slot, s, now);
  const key = `${date}|${slot}`;
  const meta = SLOT_META[slot];
  const Icon = meta.icon;
  const [time, ampm] = time12(departTime(s, slot)).split(" ");
  const forWhom = me.isDriver && target ? ` for ${nameOf(target)}` : "";

  const book = (): Promise<void> =>
    run(
      key,
      async () => {
        const { error } = await supabase.from("bookings").upsert(
          { ride_date: date, slot, rider_id: target!, status: "on", source: me.isDriver ? "driver" : "manual" },
          { onConflict: "ride_date,slot,rider_id" },
        );
        if (error) throw error;
        return me.isDriver ? `Booked ${nameOf(target!)}` : "Seat booked 🎉";
      },
      "Couldn't book that seat.",
    );

  const cancel = (bookingId: string, who: string): Promise<void> =>
    run(
      key,
      async () => {
        const { error } = await supabase.from("bookings").update({ status: "off" }).eq("id", bookingId);
        if (error) throw error;
        return who === "me" ? "Seat cancelled for this trip" : `${who} removed from this trip`;
      },
      "Couldn't cancel that seat.",
    );

  let button: { label: string; onClick?: () => void; tone: "go" | "cancel" | "off" };
  if (!me.isDriver && departed) button = { label: "Departed", tone: "off" };
  else if (!target) button = { label: "Pick a passenger above", tone: "off" };
  else if (mine) button = { label: me.isDriver ? `Cancel${forWhom}` : "Cancel my seat", tone: "cancel", onClick: () => cancel(mine.id, me.isDriver ? nameOf(target) : "me") };
  else if (free === 0) button = { label: "Car full", tone: "off" };
  else button = { label: `Book${forWhom || " seat"} · ${rupees(s.fare)}`, tone: "go", onClick: book };

  const toneClass = {
    go: slot === "to" ? "bg-am text-[#1d1300]" : "bg-pm text-white",
    cancel: "bg-bad-soft text-bad",
    off: "bg-soft text-mut",
  }[button.tone];

  return (
    <Card className="grid gap-3.5 p-4">
      <div className="flex items-center gap-3">
        <span className={`grid size-[42px] flex-none place-items-center rounded-[14px] ${meta.tint}`}>
          <Icon />
        </span>
        <div>
          <b className="block text-[17px]">{meta.title}</b>
          <small className="text-[13px] text-mut">{meta.route}</small>
        </div>
        <div className="ml-auto whitespace-nowrap text-[26px] font-extrabold tracking-[-0.02em] tabular-nums">
          {time}
          <small className="ml-[3px] text-[13px]">{ampm}</small>
        </div>
      </div>
      <div className="grid grid-cols-[repeat(auto-fill,minmax(120px,1fr))] gap-2">
        {list.map((b) => {
          const isMe = b.rider_id === me.riderId;
          const name = nameOf(b.rider_id);
          return (
            <div
              key={b.id}
              className={`flex min-h-11 items-center gap-2 rounded-[14px] bg-soft py-1.5 pl-1.5 pr-2 text-sm font-bold ${isMe ? "shadow-[inset_0_0_0_2px_var(--ok)]" : ""}`}
            >
              <Avatar id={b.rider_id} name={name} />
              <span className="flex-1 truncate">{isMe ? "You" : name}</span>
              {me.isDriver && (
                <button
                  type="button"
                  aria-label={`Remove ${name}`}
                  disabled={busy === key}
                  onClick={() => cancel(b.id, name)}
                  className="grid size-7 flex-none place-items-center rounded-full bg-bad-soft text-base leading-none text-bad"
                >
                  ×
                </button>
              )}
            </div>
          );
        })}
        {Array.from({ length: free }, (_, i) => (
          <div
            key={`free-${i}`}
            className="flex min-h-11 items-center gap-2 rounded-[14px] border-[1.5px] border-dashed border-line py-1.5 pl-1.5 pr-2 text-sm font-semibold text-mut"
          >
            <span className="grid size-8 place-items-center rounded-full bg-soft">+</span>
            Free seat
          </div>
        ))}
      </div>
      <div className="flex flex-wrap items-center gap-2.5">
        <span className="text-sm font-semibold text-mut">
          {free} of {s.seats} free
        </span>
        <button
          type="button"
          onClick={button.onClick}
          disabled={!button.onClick || busy === key}
          className={`press min-h-[50px] flex-[1_1_160px] rounded-[14px] px-4 font-bold disabled:active:scale-100 ${toneClass} ${busy === key ? "opacity-60" : ""}`}
        >
          {button.label}
        </button>
      </div>
    </Card>
  );
}
