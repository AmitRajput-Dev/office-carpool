"use client";

import { useState, type ReactNode, type SubmitEvent } from "react";
import { formatDay, rupees, time12, whatsappLink, type Rider } from "@/lib/carpool";
import { useCarpool } from "./carpool-app";
import { WhatsAppIcon } from "./icons";
import { Avatar, Card, inputClass, primaryButton, Section, softButton } from "./ui";

const APP_URL = process.env.NEXT_PUBLIC_APP_URL ?? "";
const ISO_DAYS: [number, string][] = [
  [1, "Mon"],
  [2, "Tue"],
  [3, "Wed"],
  [4, "Thu"],
  [5, "Fri"],
  [6, "Sat"],
  [7, "Sun"],
];

function Box({ title, hint, children }: { title: string; hint: string; children: ReactNode }) {
  return (
    <Card className="p-[18px]">
      <h3 className="mb-1 text-[17px] font-extrabold tracking-[-0.02em]">{title}</h3>
      <p className="mb-3 text-[13px] text-mut">{hint}</p>
      {children}
    </Card>
  );
}

const labelClass = "grid gap-1 text-[13px] font-semibold text-mut";

export function DriverSection() {
  const { me, data } = useCarpool();
  const pending = data.riders.filter((r) => r.user_id && r.user_id !== me.userId && !r.approved && r.active);
  return (
    <Section id="driver" title="Driver tools">
      <div className="grid gap-3.5 md:grid-cols-2">
        {pending.length > 0 && <PendingBox pending={pending} />}
        <PaymentBox />
        <PassengersBox />
        <SettingsBox />
      </div>
    </Section>
  );
}

function PendingBox({ pending }: { pending: Rider[] }) {
  const { supabase, busy, run } = useCarpool();
  const decide = (r: Rider, approve: boolean): Promise<void> =>
    run(
      `rider-${r.id}`,
      async () => {
        const { error } = await supabase.from("riders").update(approve ? { approved: true } : { active: false }).eq("id", r.id);
        if (error) throw error;
        return approve ? `${r.name} can book now` : `${r.name} declined`;
      },
      "Couldn't update that rider.",
    );

  return (
    <Box title="Waiting for approval" hint="New sign-ups can't book until you approve them.">
      {pending.map((r) => (
        <div key={r.id} className="flex items-center gap-3 border-b border-line py-2.5 last:border-b-0">
          <Avatar id={r.id} name={r.name} />
          <b className="flex-1 truncate text-[15px]">{r.name}</b>
          <button type="button" disabled={busy === `rider-${r.id}`} onClick={() => decide(r, false)} className={`${softButton} text-bad`}>
            Reject
          </button>
          <button type="button" disabled={busy === `rider-${r.id}`} onClick={() => decide(r, true)} className={`${softButton} border-ok bg-ok-soft text-ok`}>
            Approve
          </button>
        </div>
      ))}
    </Box>
  );
}

function PaymentBox() {
  const { supabase, me, data, today, nameOf, busy, run } = useCarpool();
  const [confirmId, setConfirmId] = useState<string | null>(null);
  const payers = data.riders.filter((r) => r.approved && r.user_id !== me.userId);

  const record = (e: SubmitEvent<HTMLFormElement>): void => {
    e.preventDefault();
    const form = e.currentTarget;
    const f = new FormData(form);
    const riderId = String(f.get("rider") ?? "");
    const amount = Math.round(Number(f.get("amount")));
    void run(
      "payment",
      async () => {
        if (!riderId || !(amount > 0)) throw new Error("Choose who paid and the amount.");
        const { error } = await supabase.from("payments").insert({
          rider_id: riderId,
          amount,
          method: String(f.get("method")),
          paid_on: String(f.get("paid_on") || today),
          recorded_by: me.userId,
        });
        if (error) throw error;
        form.reset();
        return `${rupees(amount)} recorded for ${nameOf(riderId)}`;
      },
      riderId && amount > 0 ? "Couldn't save the payment." : "Choose who paid and the amount.",
    );
  };

  const remove = (id: string): Promise<void> =>
    run(
      `pay-${id}`,
      async () => {
        const { error } = await supabase.from("payments").delete().eq("id", id);
        if (error) throw error;
        setConfirmId(null);
        return "Payment removed";
      },
      "Couldn't remove that payment.",
    );

  return (
    <Box title="Record a payment" hint="Cash or UPI received from a passenger.">
      <form onSubmit={record}>
        <div className="mb-2.5 grid grid-cols-2 gap-2.5">
          <select name="rider" aria-label="Who paid" required defaultValue="" className={inputClass}>
            <option value="" disabled>
              Who paid?
            </option>
            {payers.map((r) => (
              <option key={r.id} value={r.id}>
                {r.name}
              </option>
            ))}
          </select>
          <input name="amount" type="number" min={1} step={1} inputMode="numeric" placeholder="₹ amount" aria-label="Amount in rupees" required className={inputClass} />
          <select name="method" aria-label="Method" defaultValue="upi" className={inputClass}>
            <option value="upi">UPI</option>
            <option value="cash">Cash</option>
            <option value="other">Other</option>
          </select>
          <input name="paid_on" type="date" max={today} defaultValue={today} aria-label="Date paid" className={inputClass} />
        </div>
        <button type="submit" disabled={busy === "payment"} className={primaryButton}>
          Save payment
        </button>
      </form>
      <div className="mt-2.5 max-h-56 overflow-auto text-sm">
        {data.payments.length === 0 && <p className="py-1.5 text-mut">No payments recorded yet.</p>}
        {data.payments.map((p) => (
          <div key={p.id} className="flex items-center justify-between gap-2 border-b border-line py-1.5">
            <span>
              {nameOf(p.rider_id)}{" "}
              <span className="text-mut">
                · {formatDay(p.paid_on, { day: "numeric", month: "short" })} · {p.method.toUpperCase()}
              </span>
            </span>
            <span className="flex items-center gap-1 tabular-nums">
              {rupees(p.amount)}
              {confirmId === p.id ? (
                <button type="button" disabled={busy === `pay-${p.id}`} onClick={() => remove(p.id)} className="min-h-11 px-2 font-bold text-bad">
                  Delete?
                </button>
              ) : (
                <button type="button" aria-label="Delete payment" onClick={() => setConfirmId(p.id)} className="grid size-11 place-items-center text-lg text-bad">
                  ×
                </button>
              )}
            </span>
          </div>
        ))}
      </div>
    </Box>
  );
}

function PassengersBox() {
  const { supabase, me, data, busy, run, setActAs } = useCarpool();
  const s = data.settings;
  const people = data.riders.filter((r) => r.approved && r.user_id !== me.userId);

  const add = (e: SubmitEvent<HTMLFormElement>): void => {
    e.preventDefault();
    const form = e.currentTarget;
    const f = new FormData(form);
    const name = String(f.get("name") ?? "").trim();
    const phone = String(f.get("phone") ?? "").trim();
    if (!name) return;
    void run(
      "add-rider",
      async () => {
        const { data: row, error } = await supabase
          .from("riders")
          .insert({ name, phone: phone || null, approved: true, active: true })
          .select("id")
          .single();
        if (error) throw error;
        form.reset();
        setActAs(row.id);
        return `${name} added`;
      },
      "Couldn't add that passenger.",
    );
  };

  const toggle = (r: Rider): Promise<void> =>
    run(
      `rider-${r.id}`,
      async () => {
        const { error } = await supabase.from("riders").update({ active: !r.active }).eq("id", r.id);
        if (error) throw error;
        return r.active ? `${r.name} deactivated` : `${r.name} is active again`;
      },
      "Couldn't update that passenger.",
    );

  const invite = `Hi! I drive to T-Hub every weekday from Madhapur (leave ${time12(s.depart_to)}, return ${time12(s.depart_back)}). ${rupees(s.fare)} per ride. Set your days and book a seat here: ${APP_URL}`;

  return (
    <Box title="Passengers" hint="Add someone who won't use the app, then pick them above to book for them.">
      <form onSubmit={add} className="grid gap-2">
        <input name="name" placeholder="Name, e.g. Priya" maxLength={60} required aria-label="Passenger name" className={inputClass} />
        <div className="flex gap-2">
          <input name="phone" type="tel" placeholder="Phone (optional)" aria-label="Phone" className={inputClass} />
          <button type="submit" disabled={busy === "add-rider"} className={`${softButton} flex-none`}>
            Add
          </button>
        </div>
      </form>
      <div className="mt-3">
        {people.map((r) => (
          <div key={r.id} className={`flex items-center gap-3 border-b border-line py-2 last:border-b-0 ${r.active ? "" : "opacity-60"}`}>
            <Avatar id={r.id} name={r.name} />
            <span className="flex-1 truncate text-[15px] font-bold">
              {r.name}
              {!r.user_id && <span className="ml-1.5 text-xs font-semibold text-mut">offline</span>}
            </span>
            <button type="button" disabled={busy === `rider-${r.id}`} onClick={() => toggle(r)} className={`${softButton} text-sm`}>
              {r.active ? "Deactivate" : "Reactivate"}
            </button>
          </div>
        ))}
      </div>
      <h3 className="mb-1 mt-[18px] text-[17px] font-extrabold tracking-[-0.02em]">Invite colleagues</h3>
      <p className="mb-3 text-[13px] text-mut">They sign in with the link, then you approve them here.</p>
      <a
        href={whatsappLink(invite)}
        target="_blank"
        rel="noopener"
        className="press inline-flex min-h-11 w-full items-center justify-center gap-2 rounded-xl bg-wa px-4 font-bold text-white"
      >
        <WhatsAppIcon />
        Send invite on WhatsApp
      </a>
    </Box>
  );
}

function SettingsBox() {
  const { supabase, data, busy, run } = useCarpool();
  const s = data.settings;

  const save = (e: SubmitEvent<HTMLFormElement>): void => {
    e.preventDefault();
    const f = new FormData(e.currentTarget);
    const text = (k: string): string => String(f.get(k) ?? "").trim();
    const workdays = f.getAll("workdays").map(Number);
    void run(
      "settings",
      async () => {
        if (!workdays.length) throw new Error("Pick at least one workday.");
        const { error } = await supabase
          .from("settings")
          .update({
            fare: Math.max(0, Math.round(Number(f.get("fare")))),
            seats: Math.min(7, Math.max(1, Math.round(Number(f.get("seats"))))),
            depart_to: text("depart_to") || s.depart_to,
            depart_back: text("depart_back") || s.depart_back,
            workdays,
            pickup: text("pickup") || s.pickup,
            upi_id: text("upi_id") || null,
            upi_name: text("upi_name") || null,
          })
          .eq("id", 1);
        if (error) throw error;
        return "Settings saved";
      },
      workdays.length ? "Couldn't save settings." : "Pick at least one workday.",
    );
  };

  return (
    <Box title="Trip settings" hint="A new fare applies to new bookings only.">
      <form key={JSON.stringify(s)} onSubmit={save}>
        <div className="mb-2.5 grid grid-cols-2 gap-2.5">
          <label className={labelClass}>
            Fare (₹)
            <input name="fare" type="number" min={0} step={1} inputMode="numeric" defaultValue={s.fare} className={inputClass} />
          </label>
          <label className={labelClass}>
            Seats
            <input name="seats" type="number" min={1} max={7} step={1} inputMode="numeric" defaultValue={s.seats} className={inputClass} />
          </label>
          <label className={labelClass}>
            To office
            <input name="depart_to" type="time" defaultValue={s.depart_to.slice(0, 5)} className={inputClass} />
          </label>
          <label className={labelClass}>
            Back home
            <input name="depart_back" type="time" defaultValue={s.depart_back.slice(0, 5)} className={inputClass} />
          </label>
        </div>
        <fieldset className="mb-2.5">
          <legend className="mb-1 text-[13px] font-semibold text-mut">Workdays</legend>
          <div className="flex flex-wrap gap-1.5">
            {ISO_DAYS.map(([n, label]) => (
              <label key={n} className="has-[:checked]:border-ink has-[:checked]:bg-ink has-[:checked]:text-page grid min-h-11 min-w-11 cursor-pointer place-items-center rounded-xl border border-line bg-soft px-2.5 text-sm font-bold">
                <input type="checkbox" name="workdays" value={n} defaultChecked={s.workdays.includes(n)} className="sr-only" />
                {label}
              </label>
            ))}
          </div>
        </fieldset>
        <label className={`${labelClass} mb-2.5`}>
          Pickup point
          <input name="pickup" defaultValue={s.pickup} className={inputClass} />
        </label>
        <div className="mb-2.5 grid grid-cols-2 gap-2.5">
          <label className={labelClass}>
            UPI ID
            <input name="upi_id" defaultValue={s.upi_id ?? ""} placeholder="name@okaxis" className={inputClass} />
          </label>
          <label className={labelClass}>
            UPI name
            <input name="upi_name" defaultValue={s.upi_name ?? ""} className={inputClass} />
          </label>
        </div>
        <button type="submit" disabled={busy === "settings"} className={primaryButton}>
          Save settings
        </button>
      </form>
    </Box>
  );
}
