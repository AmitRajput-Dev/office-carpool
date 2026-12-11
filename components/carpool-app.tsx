"use client";

import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from "react";
import type { SupabaseClient } from "@supabase/supabase-js";
import { friendlyError, istToday, nextWorkdays, type Booking, type Rider, type Slot } from "@/lib/carpool";
import { loadData, type AppData, type Me } from "@/lib/load-data";
import { createClient } from "@/lib/supabase/client";
import type { Database } from "@/lib/supabase/database.types";
import { DriverSection } from "./driver-section";
import { DriverIcon, MoneyIcon, PlanIcon, TripsIcon } from "./icons";
import { MoneySection } from "./money-section";
import { PlanSection } from "./plan-section";
import { Hero, TripsSection } from "./trips-section";

type Carpool = {
  supabase: SupabaseClient<Database>;
  me: Me;
  data: AppData;
  now: number;
  today: string;
  days: string[];
  passengers: Rider[];
  nameOf: (riderId: string) => string;
  tripRiders: (date: string, slot: Slot) => Booking[];
  target: string | null;
  setActAs: (riderId: string | null) => void;
  busy: string | null;
  run: (key: string, action: () => Promise<string>, fallback: string) => Promise<void>;
  toast: (message: string) => void;
};

const CarpoolContext = createContext<Carpool | null>(null);

export function useCarpool(): Carpool {
  const ctx = useContext(CarpoolContext);
  if (!ctx) throw new Error("useCarpool must be used inside <CarpoolApp>");
  return ctx;
}

export function CarpoolApp({ me, initial, serverNow }: { me: Me; initial: AppData; serverNow: number }) {
  const supabase = useMemo(() => createClient(), []);
  const [data, setData] = useState(initial);
  const [now, setNow] = useState(serverNow);
  const [actAs, setActAs] = useState<string | null>(null);
  const [busy, setBusy] = useState<string | null>(null);
  const [toastState, setToastState] = useState<{ message: string; id: number } | null>(null);

  const toast = useCallback((message: string) => setToastState({ message, id: Date.now() }), []);

  useEffect(() => {
    if (!toastState) return;
    const t = setTimeout(() => setToastState(null), 2600);
    return () => clearTimeout(t);
  }, [toastState]);

  const refresh = useCallback(async () => {
    const at = Date.now();
    setNow(at);
    try {
      setData(await loadData(supabase, me, istToday(at)));
    } catch (err) {
      console.error(err);
      toast("Couldn't refresh. Check your connection.");
    }
  }, [supabase, me, toast]);

  useEffect(() => {
    const tick = setInterval(() => setNow(Date.now()), 30_000);
    // Phones drop the realtime socket in the background, so reload everything when the app comes back.
    const onVisible = (): void => {
      if (document.visibilityState === "visible") void refresh();
    };
    document.addEventListener("visibilitychange", onVisible);
    return () => {
      clearInterval(tick);
      document.removeEventListener("visibilitychange", onVisible);
    };
  }, [refresh]);

  useEffect(() => {
    const channel = supabase
      .channel("bookings")
      .on<Booking>("postgres_changes", { event: "*", schema: "public", table: "bookings" }, (payload) => {
        if (payload.eventType === "DELETE") return;
        const row = payload.new;
        setData((d) => ({ ...d, bookings: [...d.bookings.filter((b) => b.id !== row.id), row] }));
      })
      .subscribe();
    return () => {
      void supabase.removeChannel(channel);
    };
  }, [supabase]);

  const run = useCallback(
    async (key: string, action: () => Promise<string>, fallback: string) => {
      setBusy(key);
      try {
        toast(await action());
      } catch (err) {
        console.error(err);
        toast(friendlyError(err, fallback));
      } finally {
        setBusy(null);
        await refresh();
      }
    },
    [refresh, toast],
  );

  const today = istToday(now);
  const days = useMemo(() => nextWorkdays(today, data.settings.workdays), [today, data.settings.workdays]);
  const passengers = useMemo(
    () => data.riders.filter((r) => r.approved && r.active && r.user_id !== me.userId),
    [data.riders, me.userId],
  );
  const names = useMemo(() => new Map(data.riders.map((r) => [r.id, r.name])), [data.riders]);
  const nameOf = useCallback((id: string) => names.get(id) ?? "Passenger", [names]);
  const tripRiders = useCallback(
    (date: string, slot: Slot) =>
      data.bookings
        .filter((b) => b.ride_date === date && b.slot === slot && b.status === "on")
        .sort((a, b) => a.created_at.localeCompare(b.created_at)),
    [data.bookings],
  );
  const target = me.isDriver ? (passengers.some((p) => p.id === actAs) ? actAs : null) : me.riderId;

  const value: Carpool = {
    supabase, me, data, now, today, days, passengers, nameOf, tripRiders, target, setActAs, busy, run, toast,
  };

  return (
    <CarpoolContext.Provider value={value}>
      <Hero />
      <main className="mx-auto max-w-[1040px] px-4 pb-28 md:pb-12">
        <TripsSection />
        <PlanSection />
        <MoneySection />
        {me.isDriver && <DriverSection />}
      </main>
      <TabBar isDriver={me.isDriver} />
      <div
        role="status"
        className={`pointer-events-none fixed bottom-[110px] left-1/2 z-20 max-w-[90vw] -translate-x-1/2 rounded-[14px] bg-ink px-[18px] py-3 text-sm font-semibold text-page transition duration-200 ${toastState ? "opacity-100" : "translate-y-2.5 opacity-0"}`}
      >
        {toastState?.message}
      </div>
    </CarpoolContext.Provider>
  );
}

function TabBar({ isDriver }: { isDriver: boolean }) {
  const tabs: [string, string, ReactNode][] = [
    ["#trips", "Trips", <TripsIcon key="t" />],
    ["#plan", "Plan", <PlanIcon key="p" />],
    ["#money", "Money", <MoneyIcon key="m" />],
    ...(isDriver ? ([["#driver", "Driver", <DriverIcon key="d" />]] as [string, string, ReactNode][]) : []),
  ];
  return (
    <nav
      aria-label="Sections"
      className="shadow-card fixed inset-x-3 bottom-[max(12px,env(safe-area-inset-bottom))] z-10 flex rounded-[20px] border border-line bg-card/90 p-1.5 backdrop-blur-[14px] md:hidden"
    >
      {tabs.map(([href, label, icon]) => (
        <a
          key={href}
          href={href}
          className="grid min-h-11 flex-1 justify-items-center gap-0.5 rounded-[14px] py-1.5 text-[11px] font-bold text-mut active:bg-soft"
        >
          {icon}
          {label}
        </a>
      ))}
    </nav>
  );
}
