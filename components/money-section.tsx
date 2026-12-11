"use client";

import { formatDay, rupees, whatsappLink, type LedgerRow } from "@/lib/carpool";
import { useCarpool } from "./carpool-app";
import { WhatsAppIcon } from "./icons";
import { Avatar, Card, Section, softButton } from "./ui";

const APP_URL = process.env.NEXT_PUBLIC_APP_URL ?? "";

type Row = { id: string; name: string; rides: number; fare: number; paid: number; balance: number; upcoming: number };

const toRow = (r: LedgerRow): Row => ({
  id: r.rider_id ?? "",
  name: r.name ?? "Passenger",
  rides: r.rides_taken ?? 0,
  fare: r.fare_total ?? 0,
  paid: r.paid_total ?? 0,
  balance: r.balance ?? 0,
  upcoming: r.upcoming ?? 0,
});

function Stat({ label, value, tone }: { label: string; value: string; tone?: "due" | "ok" }) {
  const bg = tone === "due" ? "bg-bad-soft" : tone === "ok" ? "bg-ok-soft" : "bg-soft";
  const fg = tone === "due" ? "text-bad" : tone === "ok" ? "text-ok" : "";
  return (
    <div className={`rounded-2xl p-3.5 ${bg}`}>
      <small className="block text-[13px] font-semibold text-mut">{label}</small>
      <b className={`text-[clamp(22px,5vw,28px)] font-extrabold tracking-[-0.02em] tabular-nums ${fg}`}>{value}</b>
    </div>
  );
}

function BalancePill({ balance }: { balance: number }) {
  if (balance > 0) return <span className="whitespace-nowrap rounded-full bg-bad-soft px-2.5 py-1.5 text-sm font-extrabold tabular-nums text-bad">{rupees(balance)} due</span>;
  return (
    <span className="whitespace-nowrap rounded-full bg-ok-soft px-2.5 py-1.5 text-sm font-extrabold tabular-nums text-ok">
      {balance < 0 ? `${rupees(-balance)} credit` : "Settled"}
    </span>
  );
}

export function MoneySection() {
  const { me, data, today, toast } = useCarpool();

  if (!me.isDriver) {
    const r: Row = data.ledger[0]
      ? toRow(data.ledger[0])
      : { id: "", name: "", rides: 0, fare: 0, paid: 0, balance: 0, upcoming: 0 };
    return (
      <Section id="money" title="My rides & payments">
        <Card className="p-[18px]">
          <div className="mb-2 grid grid-cols-2 gap-2.5">
            <Stat
              label={r.balance > 0 ? "You owe" : r.balance < 0 ? "Credit" : "Balance"}
              value={r.balance ? rupees(Math.abs(r.balance)) : "Settled"}
              tone={r.balance > 0 ? "due" : "ok"}
            />
            <Stat label="Rides · upcoming" value={`${r.rides} · ${r.upcoming}`} />
          </div>
          <div className="grid py-3">
            <b className="text-[15px]">{rupees(r.fare)} in rides</b>
            <span className="text-[13px] text-mut">{rupees(r.paid)} paid so far · pay the driver by cash or UPI</span>
          </div>
        </Card>
      </Section>
    );
  }

  const driverRiderIds = new Set(data.riders.filter((r) => r.user_id === me.userId).map((r) => r.id));
  const activeIds = new Set(data.riders.filter((r) => r.active && r.approved).map((r) => r.id));
  const rows = data.ledger
    .map(toRow)
    .filter((r) => !driverRiderIds.has(r.id) && (activeIds.has(r.id) || r.rides > 0 || r.paid > 0))
    .sort((a, b) => b.balance - a.balance || a.name.localeCompare(b.name));
  const collected = rows.reduce((s, r) => s + r.paid, 0);
  const toCollect = rows.reduce((s, r) => s + Math.max(r.balance, 0), 0);

  const due = rows.filter((r) => r.balance > 0);
  const balanceText = due.length
    ? [
        `Carpool balances (${rupees(data.settings.fare)}/ride) as of ${formatDay(today, { day: "numeric", month: "short" })}:`,
        ...due.map((r) => `• ${r.name}: ${r.rides} rides, ${rupees(r.balance)} due`),
        `Details: ${APP_URL}`,
        "Thanks! 🚗",
      ].join("\n")
    : "Everyone is settled up. Thanks all! 🚗";

  const copy = async (): Promise<void> => {
    try {
      await navigator.clipboard.writeText(balanceText);
      toast("Copied. Paste it in your group chat.");
    } catch (err) {
      console.error(err);
      toast("Copy was blocked by the browser.");
    }
  };

  return (
    <Section id="money" title="Who owes what">
      <Card className="p-[18px]">
        <div className="mb-2 grid grid-cols-2 gap-2.5">
          <Stat label="Collected" value={rupees(collected)} tone="ok" />
          <Stat label="To collect" value={rupees(toCollect)} tone={toCollect > 0 ? "due" : undefined} />
        </div>
        {rows.length ? (
          rows.map((r) => (
            <div key={r.id} className="flex items-center gap-3 border-b border-line py-3 last:border-b-0">
              <Avatar id={r.id} name={r.name} />
              <div className="grid flex-1">
                <b className="text-[15px]">{r.name}</b>
                <span className="text-[13px] text-mut tabular-nums">
                  {r.rides} ride{r.rides === 1 ? "" : "s"} · {rupees(r.paid)} paid
                </span>
              </div>
              <BalancePill balance={r.balance} />
            </div>
          ))
        ) : (
          <p className="py-4 text-sm text-mut">No passengers yet. Send the invite from Driver tools.</p>
        )}
        <div className="mt-3 flex flex-wrap gap-2">
          <a
            href={whatsappLink(balanceText)}
            target="_blank"
            rel="noopener"
            className="press inline-flex min-h-11 flex-[1_1_160px] items-center justify-center gap-2 rounded-xl bg-wa px-4 font-bold text-white"
          >
            <WhatsAppIcon />
            Send balances on WhatsApp
          </a>
          <button type="button" onClick={copy} className={`${softButton} flex-[1_1_160px]`}>
            Copy text
          </button>
        </div>
      </Card>
    </Section>
  );
}
